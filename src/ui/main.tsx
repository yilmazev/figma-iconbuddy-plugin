import { Component, type ErrorInfo, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.tsx"
import "./main.css"

class UiErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("UI error", error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-4 text-sm text-red-200">
          <p className="font-semibold text-white">Plugin UI failed to load</p>
          <p className="mt-2 break-words">{this.state.error.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById("root")!).render(
  <UiErrorBoundary>
    <App />
  </UiErrorBoundary>
)