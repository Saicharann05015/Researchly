import { useEffect, useState } from 'react'

/**
 * QuestionTransition wraps a question content block and triggers a slide-in
 * animation when the question ID changes, giving the conversational feel.
 */
export default function QuestionTransition({ questionId, children }) {
  const [renderChildren, setRenderChildren] = useState(children)
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    setAnimating(true)
    setRenderChildren(children)
    const t = setTimeout(() => setAnimating(false), 250)
    return () => clearTimeout(t)
  }, [questionId, children])

  return (
    <div className={animating ? 'slide-in' : ''}>
      {renderChildren}
    </div>
  )
}
