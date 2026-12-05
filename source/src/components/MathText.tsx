import type { ReactNode } from 'react'

const mathToken = /(2\^\([0-9m]+\s*[−-]\s*(?:[0-9]+|prefix)\)|2\^[0-9mkh]+|10\^(?:9|\(\d+\/\d+\))|\(1−p\)\^\(N−1\)|N\^2|D_CS|D_P2P|D_[a-z]\b|U_sender|[ud]_(?:min|[si])|ACK[01])/g

function renderToken(token: string): ReactNode {
  if (token.includes('^')) {
    const [base, exponent] = token.split('^')
    return <>{base}<sup>{exponent.replaceAll('-', '−')}</sup></>
  }
  if (token.startsWith('ACK')) return <>ACK<sub>{token.slice(3)}</sub></>
  const [base, subscript] = token.split('_')
  return <><i>{base}</i><sub>{subscript}</sub></>
}

export function MathText({ children }: { children: string }) {
  const parts = children.split(mathToken)
  return <span className="math-text">{parts.map((part, index) => {
    if (index % 2 === 0) return <span key={`${part}-${index}`}>{part}</span>
    return <span className="math-token" key={`${part}-${index}`}>{renderToken(part)}</span>
  })}</span>
}
