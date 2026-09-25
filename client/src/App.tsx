import heroImg from '@/assets/hero.png';
import { Button } from '@/components/ui/button';

function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-8 text-center">
      <img src={heroImg} width={170} height={179} alt="" />
      <h1 className="text-4xl font-semibold">Better Together</h1>
      <Button>Get started</Button>
    </main>
  );
}

export default App;
