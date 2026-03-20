import { Sparkles } from 'lucide-react'

export function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 pt-[100px] animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-[image:var(--gradient-primary)] flex items-center justify-center mb-6 shadow-[var(--shadow-glow)]">
        <Sparkles className="w-8 h-8 text-primary-foreground" />
      </div>
      <h1 className="text-2xl font-semibold text-foreground mb-2">DeepSeek Chat</h1>
      <p className="text-muted-foreground text-center max-w-md leading-relaxed">
        你好，我是 DeepSeek 智能助手。你可以向我提问任何问题，我会尽力为你提供帮助。
      </p>
      <div className="grid grid-cols-2 gap-3 mt-8 max-w-md w-full">
        {[
          { text: '帮我写一段 Python 代码', icon: '💻' },
          { text: '解释一下量子计算是什么', icon: '🔬' },
          { text: '写一首关于春天的诗', icon: '🌸' },
          { text: '比较 React 和 Vue 的区别', icon: '⚖️' },
        ].map((item) => (
          <button
            key={item.text}
            className="flex items-center gap-2.5 p-3.5 rounded-xl bg-secondary border border-border text-left text-sm text-secondary-foreground hover:bg-sidebar-hover hover:border-primary/30 transition-all duration-200"
            data-suggestion={item.text}
          >
            <span className="text-base">{item.icon}</span>
            <span className="line-clamp-2">{item.text}</span>
          </button>
        ))}
      </div>
    </div>
  )
}