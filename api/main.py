from fastapi import FastAPI, HTTPException, File, UploadFile, Form, Query
from fastapi.middleware.cors import CORSMiddleware
import os
import base64
import json
import uuid
from datetime import datetime, timedelta
from io import BytesIO
from PIL import Image
from google.cloud import aiplatform
from google.cloud import storage
import vertexai
from vertexai.generative_models import GenerativeModel, Part
from dotenv import load_dotenv


# Load environment variables
load_dotenv()

app = FastAPI(title="Gemini Image Generation API")

# CORS middleware to allow requests from your Next.js app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Vertex AI Configuration
PROJECT_ID = os.getenv("GCP_PROJECT_ID", "noctale-477602")
LOCATION = os.getenv("GCP_LOCATION", "us-central1")
GOOGLE_APPLICATION_CREDENTIALS = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")

# Google Cloud Storage Configuration
GCS_BUCKET_NAME = os.getenv("GCS_BUCKET_NAME", "noctale-images")  # Bucket name
GCS_BUCKET_FOLDER = os.getenv("GCS_BUCKET_FOLDER", "image-gen")  # Folder within bucket for generated pages

# Initialize Vertex AI
# If GOOGLE_APPLICATION_CREDENTIALS is set, use service account
# Otherwise, use Application Default Credentials (like Colab's auth.authenticate_user())
try:
    if GOOGLE_APPLICATION_CREDENTIALS:
        os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = GOOGLE_APPLICATION_CREDENTIALS
        print("🔑 Using service account credentials from GOOGLE_APPLICATION_CREDENTIALS")
    else:
        print("🔑 Using Application Default Credentials (run 'gcloud auth application-default login' to set up)")
    
    aiplatform.init(project=PROJECT_ID, location=LOCATION)
    vertexai.init(project=PROJECT_ID, location=LOCATION)
    print(f"✅ Vertex AI initialized with project: {PROJECT_ID}, location: {LOCATION}")
except Exception as e:
    print(f"⚠️ Warning: Failed to initialize Vertex AI: {str(e)}")
    print("💡 To authenticate:")
    print("   1. Install gcloud CLI: https://cloud.google.com/sdk/docs/install")
    print("   2. Run: gcloud auth application-default login")
    print("   3. Or set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON file path")

# Initialize Google Cloud Storage client
def get_storage_client():
    """Get Google Cloud Storage client"""
    try:
        return storage.Client(project=PROJECT_ID)
    except Exception as e:
        print(f"⚠️ Warning: Failed to initialize GCS client: {str(e)}")
        return None

def upload_image_to_gcs(image_bytes: bytes, filename: str, content_type: str = "image/png") -> str:
    """
    Upload image to Google Cloud Storage and return the public URL
    
    Args:
        image_bytes: Image file bytes
        filename: Name for the file in GCS
        content_type: MIME type of the image
        
    Returns:
        Public URL of the uploaded image
    """
    try:
        client = get_storage_client()
        if not client:
            raise Exception("GCS client not initialized")
        
        bucket = client.bucket(GCS_BUCKET_NAME)
        
        # Create blob path with optional folder
        if GCS_BUCKET_FOLDER:
            blob_path = f"{GCS_BUCKET_FOLDER}/{filename}"
        else:
            blob_path = filename
        
        blob = bucket.blob(blob_path)
        
        # Upload the image
        blob.upload_from_string(image_bytes, content_type=content_type)
        
        # Try to get public URL first (if bucket allows public access)
        try:
            # Check if blob is publicly accessible
            blob.reload()
            if blob.public_url:
                public_url = blob.public_url
                print(f"✅ Image uploaded to GCS (public): {public_url}")
                return public_url
        except:
            pass
        
        # If not public, generate a signed URL (valid for 1 year)
        expiration = datetime.utcnow() + timedelta(days=365)
        signed_url = blob.generate_signed_url(expiration=expiration)
        print(f"✅ Image uploaded to GCS (signed URL): {signed_url}")
        return signed_url
    
    except Exception as e:
        print(f"⚠️ Warning: Failed to upload to GCS: {str(e)}")
        raise Exception(f"Failed to upload image to Google Cloud Storage: {str(e)}")


@app.get("/")
async def root():
    return {
        "message": "Gemini Image Generation API",
        "endpoints": {
            "generate_story": "/api/generate-story",
            "generate_book": "/api/generate-book",
            "refine_image": "/api/refine-image",
            "docs": "/docs"
        }
    }


@app.post("/api/generate-story")
async def generate_story(
    image: UploadFile = File(...),
    num_pages: int = Query(5),
    topic: str = Query("honesty"),
    grade: int = Query(1)
):
    """
    Generate a story from a child's drawing using Gemini 2.5 Flash
    Accepts an image upload and generates a multi-page story based on the drawing
    """
    try:
        # Print payload information
        print("=" * 50)
        print("📥 GENERATE-STORY PAYLOAD:")
        print(f"  - num_pages: {num_pages}")
        print(f"  - topic: {topic}")
        print(f"  - grade: {grade}")
        print(f"  - image filename: {image.filename}")
        print(f"  - image content_type: {image.content_type}")
        print("=" * 50)
        
        # Read and process the uploaded image
        image_contents = await image.read()
        print(f"  - image size: {len(image_contents)} bytes")
        
        # Validate image
        try:
            child_drawing = Image.open(BytesIO(image_contents))
            # Convert to PNG bytes if needed
            img_bytes = BytesIO()
            child_drawing.save(img_bytes, format='PNG')
            img_bytes = img_bytes.getvalue()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")
        
        # Note: Image is already being saved in drawings, so we don't upload to GCS here
        # GCS upload functions are available for later use if needed
        
        # Initialize the generative model
        model = "gemini-2.5-flash"
        gen_model = GenerativeModel(model)
        
        # Create image part
        image_part = Part.from_data(data=img_bytes, mime_type="image/png")
        
        # Create story prompt
        story_prompt = f"""Look at this child's drawing. Create a simple {num_pages}-page picture book story about {topic} at a {grade} reading level.

For each page, provide:
1. "story_text" - The actual words that will appear in the book (one sentence, child-friendly).
2. "image_prompt" – A detailed prompt describing the scene, character actions, setting, and mood.
Refer to the characters using visual traits the AI can recognize from the reference image (e.g., their colors, clothing, shapes, or defining features), rather than by name.

Return ONLY valid JSON:
{{
  "pages": [
    {{
      "page": 1,
      "story_text": "The text that appears in the book for page 1",
      "image_prompt": "Detailed scene description: character doing X in Y setting, showing Z emotion..."
    }},
    ... (continue for all {num_pages} pages)
  ]
}}"""
        
        # Generate story
        response = gen_model.generate_content([story_prompt, image_part])
        
        # Parse JSON response (remove markdown code blocks if present)
        response_text = response.text.strip()
        response_text = response_text.replace('```json', '').replace('```', '').strip()
        
        try:
            story_data = json.loads(response_text)
        except json.JSONDecodeError as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to parse JSON response: {str(e)}. Response: {response_text[:500]}"
            )
        
        return {
            "success": True,
            "num_pages": num_pages,
            "topic": topic,
            "grade": grade,
            "story": story_data
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating story: {str(e)}")


@app.post("/api/refine-image")
async def refine_image(
    image: UploadFile = File(...)
):
    """
    Refine a child's drawing into a polished character reference image
    Accepts an image upload and returns a refined version
    All parameters (prompt, aspect ratio) are fixed defaults
    """
    try:
        # Print payload information
        print("=" * 50)
        print("📥 REFINE-IMAGE PAYLOAD:")
        print(f"  - image filename: {image.filename}")
        print(f"  - image content_type: {image.content_type}")
        print("=" * 50)
        
        # Read and process the uploaded image
        image_contents = await image.read()
        print(f"  - image size: {len(image_contents)} bytes")
        
        # Validate and load image
        try:
            child_drawing = Image.open(BytesIO(image_contents))
            # Convert to PNG bytes
            img_bytes = BytesIO()
            child_drawing.save(img_bytes, format='PNG')
            drawing_bytes = img_bytes.getvalue()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")
        
        # Fixed refine prompt (always the same)
        refine_prompt = """You are a professional children's book illustrator.
Reimagine the child's drawing as a polished digital storybook illustration — inspired by the child's imagination, but professional technique.
Keep the same characters, colors, and general ideas, but redesign them with appealing proportions, expressive poses, and a cohesive composition.
The result should look like a beautifully illustrated children's book page, not a redrawn sketch. Don't actually generate the book though.
This image defines the art style for all future scenes — maintain the same characters, palette, and visual tone consistently.
"""
        
        # Fixed aspect ratio (always 3:4)
        aspect_ratio = "3:4"
        
        # Initialize the image generation model
        model = "gemini-2.5-flash-image"
        image_model = GenerativeModel(model)
        
        # Create image part
        drawing_part = Part.from_data(data=drawing_bytes, mime_type="image/png")
        
        try:
            # Generate refined version using image input + prompt
            response = image_model.generate_content(
                [drawing_part, refine_prompt],
                generation_config={
                    "response_modalities": ["IMAGE"],
                    "image_config": {
                        "aspect_ratio": aspect_ratio
                    }
                }
            )
            
            # Extract the generated image from response
            refined_bytes = None
            for part in response.candidates[0].content.parts:
                if part.inline_data:
                    refined_bytes = part.inline_data.data
                    break
            
            if not refined_bytes:
                raise HTTPException(
                    status_code=500, 
                    detail="Failed to extract image from response. No inline_data found in response parts."
                )
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Error generating refined image: {str(e)}"
            )
        
        # Convert refined bytes to base64
        refined_base64 = base64.b64encode(refined_bytes).decode('utf-8')
        
        # Get image size
        refined_img = Image.open(BytesIO(refined_bytes))
        img_size = list(refined_img.size)
        
        return {
            "success": True,
            "image_base64": refined_base64,
            "size": img_size,
            "aspect_ratio": aspect_ratio,
            "model": model
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error refining image: {str(e)}")


@app.post("/api/generate-book")
async def generate_book(
    image: UploadFile = File(...),
    story_data: str = Form(...)
):
    """
    Generate a complete picture book from a child's drawing and story data
    Refines the child's drawing into a polished character reference, then generates all story pages
    Accepts an image and story data (JSON), returns all pages with images
    """
    try:
        # Print payload information
        print("=" * 50)
        print("📥 GENERATE-BOOK PAYLOAD:")
        print(f"  - image filename: {image.filename}")
        print(f"  - image content_type: {image.content_type}")
        print(f"  - story_data length: {len(story_data)} characters")
        print(f"  - story_data preview: {story_data[:200]}...")
        print("=" * 50)
        
        # Parse story data
        try:
            story = json.loads(story_data)
            print(f"  - parsed story pages count: {len(story.get('pages', []))}")
            if 'pages' not in story:
                raise HTTPException(status_code=400, detail="Story data must contain 'pages' array")
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=400, detail=f"Invalid JSON in story_data: {str(e)}")
        
        # Read and process the uploaded image
        image_contents = await image.read()
        print(f"  - image size: {len(image_contents)} bytes")
        
        # Print full story data structure
        print("  - Full story data:")
        print(json.dumps(story, indent=2))
        
        # Validate and load image
        try:
            child_drawing = Image.open(BytesIO(image_contents))
            # Convert to PNG bytes
            img_bytes = BytesIO()
            child_drawing.save(img_bytes, format='PNG')
            drawing_bytes = img_bytes.getvalue()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")
        
        # Fixed refine prompt (always the same)
        refine_prompt = """You are a professional children's book illustrator.
Reimagine the child's drawing as a polished digital storybook illustration — inspired by the child's imagination, but professional technique.
Keep the same characters, colors, and general ideas, but redesign them with appealing proportions, expressive poses, and a cohesive composition.
The result should look like a beautifully illustrated children's book page, not a redrawn sketch. Don't actually generate the book though.
This image defines the art style for all future scenes — maintain the same characters, palette, and visual tone consistently.
"""
        
        # Fixed aspect ratio (always 3:4)
        aspect_ratio = "3:4"
        
        # Initialize the image generation model
        model = "gemini-2.5-flash-image"
        image_model = GenerativeModel(model)
        
        # Create image part
        drawing_part = Part.from_data(data=drawing_bytes, mime_type="image/png")
        
        try:
            # Generate refined version using image input + prompt
            # Colab format: dict with response_modalities and image_config
            response = image_model.generate_content(
                [drawing_part, refine_prompt],
                generation_config={
                    "response_modalities": ["IMAGE"],
                    "image_config": {
                        "aspect_ratio": aspect_ratio
                    }
                }
            )
            
            # Extract the generated image from response
            refined_bytes = None
            for part in response.candidates[0].content.parts:
                if part.inline_data:
                    refined_bytes = part.inline_data.data
                    break
            
            if not refined_bytes:
                raise HTTPException(
                    status_code=500, 
                    detail="Failed to extract image from response. No inline_data found in response parts."
                )
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Error generating refined image: {str(e)}"
            )
        
        # Step 2: Use refined image to generate pages (internal call, no HTTP)
        try:
            # Validate and prepare refined image
            refined_img = Image.open(BytesIO(refined_bytes))
            img_bytes_obj = BytesIO()
            refined_img.save(img_bytes_obj, format='PNG')
            refined_ref_bytes = img_bytes_obj.getvalue()
            
            # Create image part for reference
            refined_ref_part = Part.from_data(data=refined_ref_bytes, mime_type="image/png")
            
            # Generate pages
            picture_book_pages = []
            errors = []
            
            for page in story['pages']:
                try:
                    page_num = page.get('page', len(picture_book_pages) + 1)
                    image_prompt = page.get('image_prompt', '')
                    story_text = page.get('story_text', '')
                    
                    if not image_prompt:
                        errors.append(f"Page {page_num}: Missing image_prompt")
                        continue
                    
                    # Create page prompt
                    page_prompt = f"""Using the EXACT characters, art style, and colors from the reference image, 
create this scene:

{image_prompt}
You are a professional children's book illustrator. Don't add text.
Use the reference image only to match the characters' designs, colors, and overall art style. IMPORTANT: Keep the same number of characters! DO NOT DUPLICATE or remove characters!
Keep the characters same outfits, colors, and visual style — 
but create entirely new compositions, poses, and actions to depict the described story scene.
Match the illustration technique, texture, and color palette exactly so it looks like part of the same picture book series.
The result should be a high-quality digital storybook illustration consistent with the reference image's style and quality."""
                    
                    # Generate page using refined characters as reference + scene prompt
                    # Colab format: dict with response_modalities and image_config
                    response = image_model.generate_content(
                        [refined_ref_part, page_prompt],
                        generation_config={
                            "response_modalities": ["IMAGE"],
                            "image_config": {
                                "aspect_ratio": aspect_ratio
                            }
                        }
                    )
                    
                    # Extract the generated image
                    page_bytes = None
                    for part in response.candidates[0].content.parts:
                        if part.inline_data:
                            page_bytes = part.inline_data.data
                            break
                    
                    if not page_bytes:
                        errors.append(f"Page {page_num}: Failed to extract image from response")
                        continue
                    
                    # Convert to PIL Image
                    page_image = Image.open(BytesIO(page_bytes))
                    
                    # Convert to bytes for upload
                    buffered = BytesIO()
                    page_image.save(buffered, format="PNG")
                    img_bytes_data = buffered.getvalue()
                    
                    # Upload page image to Google Cloud Storage
                    page_image_url = None
                    try:
                        # Generate unique filename for page
                        unique_id = uuid.uuid4().hex[:8]
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                        page_filename = f"page_{page_num}_{timestamp}_{unique_id}.png"
                        
                        # Upload to GCS
                        page_image_url = upload_image_to_gcs(img_bytes_data, page_filename, content_type="image/png")
                    except Exception as e:
                        print(f"⚠️ Warning: Failed to upload page {page_num} to GCS: {str(e)}")
                        # If GCS upload fails, we can't return the page (or handle error as needed)
                        errors.append(f"Page {page_num}: Failed to upload to GCS - {str(e)}")
                        continue
                    
                    # Return only the GCS URL (base64 would be too bulky for API response)
                    picture_book_pages.append({
                        'page': page_num,
                        'story_text': story_text,
                        'image_url': page_image_url,  # GCS URL for MongoDB storage and frontend display
                        'size': page_image.size
                    })
                    
                except Exception as e:
                    errors.append(f"Page {page.get('page', 'unknown')}: {str(e)}")
                    continue
            
            if not picture_book_pages and errors:
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to generate any pages. Errors: {'; '.join(errors)}"
                )
            
            return {
                "success": True,
                "pages": picture_book_pages,
                "total_pages": len(picture_book_pages),
                "errors": errors if errors else None
            }
        
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Error generating pages: {str(e)}"
            )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in generate-book endpoint: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
