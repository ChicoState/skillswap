import { Header } from "./components/Header";
import { SkillsGrid } from "./components/SkillsGrid";

export default function App() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <SkillsGrid />
      </main>
    </div>
  );
}