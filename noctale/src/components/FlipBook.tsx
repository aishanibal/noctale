'use client';
import React, { forwardRef } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import HTMLFlipBook to avoid SSR issues
const HTMLFlipBook = dynamic(
  () => import('react-pageflip').then((mod) => mod.default),
  { ssr: false }
);

export type StoryPage = {
  page: number;
  title?: string;
  text?: string;
  imageUrl?: string;
};

// Page component that react-pageflip will render
const BookPage = forwardRef<HTMLDivElement, { data: StoryPage }>(({ data }, ref) => (
  <div ref={ref} className="demoPage">
    <div className="page-content">
      <div className="pokemon-container">
        {data.imageUrl && (
          <img
            src={data.imageUrl}
            alt={data.title ?? `Page ${data.page}`}
            style={{ maxHeight: '200px', width: 'auto', objectFit: 'contain' }}
          />
        )}
        <div className="pokemon-info">
          {data.title && <h2 className="pokemon-name">{data.title}</h2>}
          {data.text && <p className="pokemon-description">{data.text}</p>}
        </div>
      </div>
    </div>
  </div>
));

BookPage.displayName = 'BookPage';

export default function FlipBook({ pages }: { pages: StoryPage[] }) {
  return (
    <div className="container">
      {/* @ts-ignore - react-pageflip types aren't perfect */}
      <HTMLFlipBook
        width={370}
        height={500}
        maxShadowOpacity={0.5}
        drawShadow={true}
        showCover={true}
        size="fixed"
        mobileScrollSupport={true}
        className="flip-book"
      >
        {/* Cover page */}
        <div className="page cover">
          <div className="page-content">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/9/98/International_Pok%C3%A9mon_logo.svg"
              alt="Story Book"
              className="pokemon-logo"
            />
            <h1 style={{ color: 'white', fontSize: '24px', marginTop: '20px' }}>
              Story Book
            </h1>
          </div>
        </div>

        {/* Story pages */}
        {pages.map((p) => (
          <BookPage key={p.page} data={p} />
        ))}
      </HTMLFlipBook>
    </div>
  );
}

