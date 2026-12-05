import { Bot, Brain, Code2, Gamepad2, Lightbulb, PenTool, ScrollText, Sparkles, Wrench, type LucideIcon } from 'lucide-react'

/** Icon and label for each event category the backend uses. Unknown categories get a sparkle. */
const META: Record<string, { icon: LucideIcon; label: string }> = {
  coding: { icon: Code2, label: 'Coding' },
  robotics: { icon: Bot, label: 'Robotics' },
  'ai & data': { icon: Brain, label: 'AI & Data' },
  ai: { icon: Brain, label: 'AI & ML' },
  gaming: { icon: Gamepad2, label: 'Gaming' },
  innovation: { icon: Lightbulb, label: 'Innovation' },
  design: { icon: PenTool, label: 'Design' },
  quiz: { icon: ScrollText, label: 'Quiz' },
  workshop: { icon: Wrench, label: 'Workshop' },
}

export const categoryMeta = (category: string) => META[category.trim().toLowerCase()] ?? { icon: Sparkles, label: category }
