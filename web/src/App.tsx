import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AIAdvisorDrawer } from './components/AIAdvisorDrawer'
import { AuthModal } from './components/AuthModal'
import { ComposeModal } from './components/ComposeModal'
import { Layout } from './components/Layout'
import { PostDetailModal } from './components/PostDetailModal'
import { AuthProvider } from './context/AuthContext'
import { DiscoverPage } from './pages/DiscoverPage'
import { HelpPage } from './pages/HelpPage'
import { MapPage } from './pages/MapPage'
import { PetsPage } from './pages/PetsPage'
import { QAReviewPage } from './pages/QAReviewPage'
import type { Post } from './types/api'

function AppShell() {
  const [searchQuery, setSearchQuery] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)
  const [composeType, setComposeType] = useState<'daily' | 'qa' | 'review'>('daily')
  const [aiOpen, setAiOpen] = useState(false)
  const [aiMode, setAiMode] = useState<'advisor' | 'ingredients' | 'caption'>('advisor')
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const openCompose = (t: 'daily' | 'qa' | 'review' = 'daily') => {
    setComposeType(t)
    setComposeOpen(true)
  }

  const openAI = (mode: 'advisor' | 'ingredients' | 'caption' = 'advisor') => {
    setAiMode(mode)
    setAiOpen(true)
  }

  return (
    <>
      <Routes>
        <Route
          element={
            <Layout
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenAuth={() => setAuthOpen(true)}
              onOpenCompose={() => openCompose('daily')}
              onOpenAI={() => openAI('advisor')}
            />
          }
        >
          <Route
            index
            element={
              <DiscoverPage
                searchQuery={searchQuery}
                refreshKey={refreshKey}
                onSelectPost={setSelectedPost}
                onRequireAuth={() => setAuthOpen(true)}
                onOpenCompose={() => openCompose('daily')}
                onOpenAI={() => openAI('advisor')}
              />
            }
          />
          <Route
            path="/qa"
            element={
              <QAReviewPage
                refreshKey={refreshKey}
                onSelectPost={setSelectedPost}
                onRequireAuth={() => setAuthOpen(true)}
                onOpenComposeWithType={(t) => openCompose(t)}
                onOpenAIIngredients={() => openAI('ingredients')}
              />
            }
          />
          <Route path="/map" element={<MapPage onRequireAuth={() => setAuthOpen(true)} />} />
          <Route path="/help" element={<HelpPage onRequireAuth={() => setAuthOpen(true)} />} />
          <Route
            path="/pets"
            element={<PetsPage onRequireAuth={() => setAuthOpen(true)} onSelectPost={setSelectedPost} />}
          />
        </Route>
      </Routes>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ComposeModal
        key={`${composeType}-${composeOpen}`}
        open={composeOpen}
        defaultType={composeType}
        onClose={() => setComposeOpen(false)}
        onCreated={() => setRefreshKey((k) => k + 1)}
      />
      <AIAdvisorDrawer
        key={`${aiMode}-${aiOpen}`}
        open={aiOpen}
        initialMode={aiMode}
        onClose={() => setAiOpen(false)}
      />
      <PostDetailModal
        post={selectedPost}
        onClose={() => setSelectedPost(null)}
        onRequireAuth={() => setAuthOpen(true)}
        onUpdated={(updated) => {
          setSelectedPost(updated)
          setRefreshKey((k) => k + 1)
        }}
      />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  )
}
