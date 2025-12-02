// app/(main)/layout.js
"use client";

import Header from "@/components/layouts/Header";
import Sidebar from "@/components/layouts/Sidebar";
import OfflineBanner from "@/components/OfflineBanner";
import AuthCheck from "@/components/layouts/AuthCheck";

export default function MainLayout({ children }) {
  return (
    <AuthCheck>
      {/* The main container for the whole page.
          'flex' arranges the sidebar and main content side-by-side.
          'h-screen' makes it take the full viewport height. */}
      <div className="flex h-screen bg-gray-50">
        {/* The Sidebar component. It handles its own state (mobile/desktop). */}
        <Sidebar />

        {/* The Main Content Area */}
        {/* 'flex-1' makes it take up all the remaining horizontal space. */}
        {/* 'flex flex-col' creates a vertical flex container for the Header and the main content. */}
        {/* 'overflow-hidden' is crucial to prevent the whole page from scrolling. */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Header remains fixed at the top of the main content area. */}
          <Header />

          {/* The <main> element will now be the scrollable part of the layout. */}
          {/* 'flex-1' makes it take all available vertical space under the Header. */}
          {/* 'overflow-y-auto' adds a vertical scrollbar ONLY when the content is too long. */}
          <main className="flex-1 overflow-y-auto p-6">
            <div className="max-w-7xl mx-auto">{children}</div>
          </main>
        </div>
      </div>
    </AuthCheck>
  );
}
