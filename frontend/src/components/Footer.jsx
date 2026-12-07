const links = [
  ['Instagram', 'https://www.instagram.com/ligastudentilorelectronistilse', <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></>],
  ['Facebook', 'https://www.facebook.com/lseorgro', <><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" /><path d="M13.5 22v-8h2.7l.5-3h-3.2V9c0-.9.4-1.5 1.6-1.5h1.7V4.8l-2.2-.2c-2.9 0-4.5 1.7-4.5 4.6V11H8v3h2.1v8" fill="white" stroke="none" /></>],
  ['YouTube', 'https://www.youtube.com/user/lsebucuresti', <><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 6 3-6 3z" fill="currentColor" stroke="none" /></>],
  ['Contact Liga', 'https://lsebucuresti.org/', <><path d="M3 4h18v13H11l-5 4v-4H3z" /><path d="M7 9h10m-10 4h6" /></>]
]

export default function Footer() {
  return <footer className="site-footer"><nav aria-label="Contact și rețele sociale">{links.map(([name, url, icon]) =>
    <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name} title={name}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">{icon}</svg></a>
  )}</nav></footer>
}
