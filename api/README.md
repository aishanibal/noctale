# Vertex AI Image Generation API

FastAPI server for calling Vertex AI Gemini APIs, specifically for image generation.

## Setup

1. Install dependencies:
```bash
cd api
pip install -r requirements.txt
```

2. Set up Google Cloud authentication (similar to Colab's `auth.authenticate_user()`):

   **Recommended: Application Default Credentials (Easiest - like Colab)**
   
   1. Install Google Cloud SDK (if you haven't):
      ```bash
      # macOS
      brew install google-cloud-sdk
      
      # Or download from: https://cloud.google.com/sdk/docs/install
      ```
   
   2. Add gcloud to your PATH (add to your `~/.zshrc` or `~/.bashrc`):
      ```bash
      echo 'export PATH="/opt/homebrew/share/google-cloud-sdk/bin:$PATH"' >> ~/.zshrc
      source ~/.zshrc
      ```
      Or run directly:
      ```bash
      export PATH="/opt/homebrew/share/google-cloud-sdk/bin:$PATH"
      ```
   
   3. Authenticate with your Google account:
      ```bash
      gcloud auth application-default login
      ```
      This will open a browser window for you to sign in with your Google account (the same one you use in Colab).
   
   4. Create a `.env` file in the `api/` directory (optional - these are the defaults):
      ```
      GCP_PROJECT_ID=noctale-477602
      GCP_LOCATION=us-central1
      ```
      **Note:** You don't need to set `GOOGLE_APPLICATION_CREDENTIALS` - it will automatically use your authenticated account!

   **Alternative: Service Account (for production)**
   - Download a service account JSON key from Google Cloud Console
   - Create a `.env` file:
   ```
   GCP_PROJECT_ID=noctale-477602
   GCP_LOCATION=us-central1
   GOOGLE_APPLICATION_CREDENTIALS=/path/to/your/service-account-key.json
   ```

3. Run the server:
```bash
python main.py
```

Or with uvicorn directly:
```bash
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`
API documentation will be available at `http://localhost:8000/docs`

## API Endpoints

### POST /api/generate-image
Generate image using Vertex AI Image Generation Model

**Request Body:**
```json
{
  "prompt": "A beautiful sunset over mountains",
  "model": "imagegeneration@006",
  "number_of_images": 1,
  "negative_prompt": "blurry, low quality",
  "seed": 42,
  "guidance_scale": 7.5,
  "aspect_ratio": "16:9"
}
```

**Response:**
```json
{
  "success": true,
  "prompt": "A beautiful sunset over mountains",
  "number_of_images": 1,
  "images": [
    {
      "image_base64": "base64_encoded_image_data",
      "size": [1024, 1024]
    }
  ],
  "model": "imagegeneration@006"
}
```

### POST /api/generate-text
Generate text using Vertex AI Generative Model (Gemini)

**Request Body:**
```json
{
  "prompt": "Write a story about...",
  "model": "gemini-pro",
  "temperature": 0.7,
  "max_tokens": 2048
}
```

### POST /api/refine-image
Refine a child's drawing using Gemini 2.5 Flash Image (image-to-image generation)

**Request:** (multipart/form-data)
- `image`: Image file (required)
- `refine_prompt`: Custom refinement prompt (optional, uses default if not provided)
- `aspect_ratio`: Aspect ratio for output image (default: "3:4", options: "3:4", "4:3", "1:1", "16:9", "9:16")
- `model`: Model to use (default: "gemini-2.5-flash-image")

**Example using curl:**
```bash
curl -X POST "http://localhost:8000/api/refine-image" \
  -F "image=@drawing.png" \
  -F "aspect_ratio=3:4"
```

**Response:**
```json
{
  "success": true,
  "image_base64": "base64_encoded_refined_image",
  "size": [1024, 768],
  "aspect_ratio": "3:4",
  "model": "gemini-2.5-flash-image"
}
```

### POST /api/generate-pages
Generate picture book pages using refined character reference and story data

**Request:** (multipart/form-data)
- `refined_image`: Refined character reference image file (required)
- `story_data`: JSON string of story data with pages (required)
- `aspect_ratio`: Aspect ratio for output images (default: "3:4")
- `model`: Model to use (default: "gemini-2.5-flash-image")

**Example using JavaScript:**
```javascript
const formData = new FormData();
formData.append('refined_image', refinedImageFile);
formData.append('story_data', JSON.stringify(storyData)); // Story data from generate-story endpoint
formData.append('aspect_ratio', '3:4');

const response = await fetch('http://localhost:8000/api/generate-pages', {
  method: 'POST',
  body: formData
});

const data = await response.json();
// data.pages contains array of pages with story_text and image_base64
```

**Response:**
```json
{
  "success": true,
  "pages": [
    {
      "page": 1,
      "story_text": "The story text for page 1",
      "image_base64": "base64_encoded_image",
      "size": [1024, 768]
    },
    ...
  ],
  "total_pages": 5,
  "errors": null,
  "aspect_ratio": "3:4",
  "model": "gemini-2.5-flash-image"
}
```

### POST /api/generate-story
Generate a multi-page story from a child's drawing using Gemini 2.5 Flash

**Request:** (multipart/form-data)
- `image`: Image file (required)
- `num_pages`: Number of story pages (default: 5)
- `topic`: Story topic/moral (default: "honesty")
- `grade`: Reading level grade (default: 10)
- `model`: Model to use (default: "gemini-2.5-flash")

**Example using curl:**
```bash
curl -X POST "http://localhost:8000/api/generate-story" \
  -F "image=@drawing.png" \
  -F "num_pages=5" \
  -F "topic=honesty" \
  -F "grade=10"
```

**Example using JavaScript (FormData):**
```javascript
const formData = new FormData();
formData.append('image', imageFile);
formData.append('num_pages', '5');
formData.append('topic', 'honesty');
formData.append('grade', '10');

const response = await fetch('http://localhost:8000/api/generate-story', {
  method: 'POST',
  body: formData
});
```

**Response:**
```json
{
  "success": true,
  "num_pages": 5,
  "topic": "honesty",
  "grade": 10,
  "story": {
    "pages": [
      {
        "page": 1,
        "story_text": "The text for page 1",
        "image_prompt": "Detailed scene description..."
      },
      ...
    ]
  },
  "model": "gemini-2.5-flash"
}
```

## Integration

You can integrate this with your Next.js app by calling these endpoints from your frontend or API routes.

## Complete Workflow

The typical workflow for creating a picture book:

1. **Generate Story**: Upload child's drawing → `/api/generate-story` → Get story data with pages
2. **Refine Characters**: Upload child's drawing → `/api/refine-image` → Get refined character reference
3. **Generate Pages**: Upload refined image + story data → `/api/generate-pages` → Get all page images

**Example workflow in JavaScript:**
```javascript
// Step 1: Generate story
const storyFormData = new FormData();
storyFormData.append('image', childDrawingFile);
storyFormData.append('num_pages', '5');
storyFormData.append('topic', 'honesty');
storyFormData.append('grade', '10');

const storyResponse = await fetch('http://localhost:8000/api/generate-story', {
  method: 'POST',
  body: storyFormData
});
const storyData = await storyResponse.json();

// Step 2: Refine characters
const refineFormData = new FormData();
refineFormData.append('image', childDrawingFile);
refineFormData.append('aspect_ratio', '3:4');

const refineResponse = await fetch('http://localhost:8000/api/refine-image', {
  method: 'POST',
  body: refineFormData
});
const refinedData = await refineResponse.json();

// Convert refined image base64 to blob
const refinedImageBlob = await fetch(`data:image/png;base64,${refinedData.image_base64}`)
  .then(res => res.blob());

// Step 3: Generate pages
const pagesFormData = new FormData();
pagesFormData.append('refined_image', refinedImageBlob, 'refined.png');
pagesFormData.append('story_data', JSON.stringify(storyData.story));
pagesFormData.append('aspect_ratio', '3:4');

const pagesResponse = await fetch('http://localhost:8000/api/generate-pages', {
  method: 'POST',
  body: pagesFormData
});
const pagesData = await pagesResponse.json();

// pagesData.pages now contains all pages with images and story text
```

**Note:** 
- The image generation endpoint returns base64-encoded images. You can decode them on the frontend or save them directly.
- The story generation endpoint accepts multipart/form-data and returns a JSON structure with pages containing story text and image prompts.
- The refine-image endpoint uses image-to-image generation to create a polished, professional illustration from a child's drawing while maintaining their creative vision.
- The generate-pages endpoint creates consistent illustrations for each story page using the refined character reference as a style guide.

