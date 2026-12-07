import { Mark, Wordmark } from '../components/Brand'

export default function Home({ user }) {
  return <>
    <section className="home-hero" aria-labelledby="home-title">
      <div className="viewfinder" aria-hidden="true"><i /><i /><i /><i /></div>
      <h1 className="home-logo" id="home-title"><span className="sr-only">IT Vlogs</span><Mark /><Wordmark /></h1>
    </section>
    <a className="home-band" href={user ? '#/profile' : '#/vlogs'}>{user ? 'Ai intrat în cont! Hatz cu vlog' : 'Bine ai venit la platforma de vloguri a departamentului de IT!'}</a>
    <div className="home-bottom" aria-hidden="true">
      <img className="bottom-phone" src="/images/camera.webp" alt="" />
      <img className="bottom-turtle" src="/images/mascot.webp" alt="" />
      <img className="bottom-people" src="/images/crew.webp" alt="" />
    </div>
  </>
}
