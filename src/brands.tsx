import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Backdrop from './components/Backdrop'
import ReelCarousel from './components/ReelCarousel'

/** quenifer.com/brands: the heading on the left, the QuenTalk reels carousel on the right. */
function Brands() {
  return (
    <>
      <Backdrop />
      <main className="grid min-h-svh grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-8 overflow-x-clip px-[6vw] max-[900px]:grid-cols-1 max-[900px]:content-center max-[900px]:gap-10 max-[900px]:py-16">
        {/* Heading and byline sit a little above the carousel's middle */}
        <div className="relative -top-[40px] max-[900px]:top-0 max-[900px]:text-center">
          <h1 className="font-serif text-[clamp(3rem,6.2vw,6.5rem)] leading-[1.02] font-normal tracking-[-0.015em] text-black max-[900px]:text-center">
            Brand Partnerships
            <br />
            &amp; UGC
          </h1>
          <a
            href="https://www.instagram.com/queniferlung/"
            target="_blank"
            rel="noopener"
            className="mt-[30px] inline-block font-sans text-[17px] leading-none text-[#555] underline-offset-4 hover:text-black hover:underline"
          >
            By @queniferlung
          </a>
        </div>
        <ReelCarousel />
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Brands />
  </StrictMode>,
)
