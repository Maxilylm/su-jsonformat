import { useState } from 'react'

interface TreeViewProps {
  data: unknown
  onPathClick: (path: (string | number)[]) => void
}

export function TreeView({ data, onPathClick }: TreeViewProps) {
  return (
    <div className="tree-view">
      <TreeNode value={data} path={[]} onPathClick={onPathClick} />
    </div>
  )
}

interface TreeNodeProps {
  keyName?: string | number
  value: unknown
  path: (string | number)[]
  onPathClick: (path: (string | number)[]) => void
}

function TreeNode({ keyName, value, path, onPathClick }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(true)
  const isObject = value !== null && typeof value === 'object'
  const isArray = Array.isArray(value)
  const entries = isObject ? Object.entries(value as Record<string, unknown>) : []

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onPathClick(path)
  }

  if (!isObject) {
    return (
      <div className="tree-leaf" onClick={handleClick}>
        {keyName !== undefined && <span className="tree-key">{JSON.stringify(String(keyName))}: </span>}
        <span className={`tree-value tree-${typeof value === 'string' ? 'string' : value === null ? 'null' : typeof value}`}>
          {JSON.stringify(value)}
        </span>
      </div>
    )
  }

  return (
    <div className="tree-branch">
      <div className="tree-label" onClick={(e) => { e.stopPropagation(); setExpanded(!expanded) }}>
        <span className={`tree-toggle ${expanded ? 'open' : ''}`}>&#9654;</span>
        {keyName !== undefined && (
          <span className="tree-key" onClick={handleClick}>{JSON.stringify(String(keyName))}: </span>
        )}
        <span className="tree-bracket" onClick={handleClick}>
          {isArray ? '[' : '{'}
          {!expanded && <span className="tree-collapsed">...{isArray ? ']' : '}'} ({entries.length})</span>}
        </span>
      </div>
      {expanded && (
        <div className="tree-children">
          {entries.map(([k, v], i) => (
            <TreeNode
              key={k}
              keyName={isArray ? i : k}
              value={v}
              path={[...path, isArray ? i : k]}
              onPathClick={onPathClick}
            />
          ))}
          <div className="tree-bracket-close">{isArray ? ']' : '}'}</div>
        </div>
      )}
    </div>
  )
}
