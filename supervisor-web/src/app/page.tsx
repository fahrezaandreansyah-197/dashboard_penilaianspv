import Dashboard from '@/components/Dashboard'
import Setup from '@/components/Setup'

export default function Home() {
  return (
    <>
      <Setup><Dashboard editable={false} /></Setup>
      <footer className="foot"><a href="/admin/">Masuk sebagai admin</a></footer>
    </>
  )
}
