import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Backdrop from './components/Backdrop'

/** quenifer.com/brands: for now just the heading, on the same backdrop as the home page. */
function Brands() {
  return (
    <>
      <Backdrop />
      <main className="flex min-h-svh items-center justify-center px-4 text-center">
        <h1 className="font-serif text-[clamp(3.5rem,min(19vw,15svh),8.5rem)] leading-none font-normal tracking-[-0.015em] text-black">
          Brands
        </h1>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Brands />
  </StrictMode>,
)
