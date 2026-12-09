import { useId } from 'react'
import { lectureGraph } from '../lib/routingAlgorithms'

const positions: Record<string, [number, number]> = { u: [55, 160], v: [200, 45], w: [395, 65], x: [200, 280], y: [395, 260], z: [545, 160] }

export function RoutingGraphVisual({ source = 'u' }: { source?: string }) {
  const id = useId()
  return <figure className="routing-graph"><svg viewBox="0 0 600 330" role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}><title id={`${id}-title`}>Six-router weighted lecture graph</title><desc id={`${id}-description`}>Undirected links: {lectureGraph.edges.map(([a, b, cost]) => `${a} to ${b} cost ${cost}`).join('; ')}.</desc>
    {lectureGraph.edges.map(([a, b, cost]) => {
      const [x1, y1] = positions[a]; const [x2, y2] = positions[b]
      const x = (x1 + x2) / 2; const y = (y1 + y2) / 2
      return <g key={`${a}-${b}`}><line x1={x1} y1={y1} x2={x2} y2={y2}/><rect x={x - 12} y={y - 13} width="24" height="26" rx="4"/><text x={x} y={y + 6}>{cost}</text></g>
    })}
    {lectureGraph.nodes.map(node => <g key={node}><circle cx={positions[node][0]} cy={positions[node][1]} r="22"/><text className="routing-node" x={positions[node][0]} y={positions[node][1] + 6}>{node}</text></g>)}
  </svg><figcaption>Undirected lecture graph. Every line label is a link cost, not a hop count. Source: {source}.</figcaption></figure>
}
