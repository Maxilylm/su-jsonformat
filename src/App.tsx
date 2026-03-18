import { useState, useCallback } from 'react'
import { TreeView } from './components/TreeView'
import './App.css'

const SAMPLE_JSON = `{
  "name": "JSON Formatter",
  "version": "1.0.0",
  "features": ["format", "validate", "minify", "tree view"],
  "config": {
    "theme": "dark",
    "indent": 2
  },
  "active": true,
  "count": 42
}`

function getJsonPath(path: (string | number)[]): string {
  return '$' + path.map(p =>
    typeof p === 'number' ? `[${p}]` : /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(p) ? `.${p}` : `["${p}"]`
  ).join('')
}

function getErrorLine(error: string, input: string): number | null {
  const posMatch = error.match(/position\s+(\d+)/i)
  if (posMatch) {
    const pos = parseInt(posMatch[1])
    const before = input.substring(0, pos)
    return before.split('\n').length
  }
  const lineMatch = error.match(/line\s+(\d+)/i)
  if (lineMatch) return parseInt(lineMatch[1])
  return null
}

type Tab = 'formatted' | 'tree' | 'diff'

function App() {
  const [input, setInput] = useState(SAMPLE_JSON)
  const [indent, setIndent] = useState(2)
  const [tab, setTab] = useState<Tab>('formatted')
  const [copied, setCopied] = useState(false)
  const [pathCopied, setPathCopied] = useState('')
  const [diffLeft, setDiffLeft] = useState('')
  const [diffRight, setDiffRight] = useState('')

  const parseResult = useCallback(() => {
    try {
      const parsed = JSON.parse(input)
      return { parsed, formatted: JSON.stringify(parsed, null, indent), error: null }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Invalid JSON'
      return { parsed: null, formatted: null, error: msg }
    }
  }, [input, indent])

  const result = parseResult()
  const errorLine = result.error ? getErrorLine(result.error, input) : null

  const handleFormat = () => {
    if (result.formatted) setInput(result.formatted)
  }

  const handleMinify = () => {
    if (result.parsed !== null) {
      setInput(JSON.stringify(result.parsed))
    }
  }

  const handleCopy = () => {
    const text = result.formatted || input
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleClear = () => {
    setInput('')
  }

  const handlePathClick = (path: (string | number)[]) => {
    const jp = getJsonPath(path)
    navigator.clipboard.writeText(jp)
    setPathCopied(jp)
    setTimeout(() => setPathCopied(''), 2000)
  }

  const diffResult = useCallback(() => {
    try {
      const left = JSON.parse(diffLeft)
      const right = JSON.parse(diffRight)
      return { left, right, error: null }
    } catch {
      return { left: null, right: null, error: 'Both sides must be valid JSON' }
    }
  }, [diffLeft, diffRight])

  const computeDiff = (a: unknown, b: unknown, path = ''): { path: string; type: 'added' | 'removed' | 'changed'; oldVal?: string; newVal?: string }[] => {
    const diffs: { path: string; type: 'added' | 'removed' | 'changed'; oldVal?: string; newVal?: string }[] = []
    if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) {
      diffs.push({ path: path || '$', type: 'changed', oldVal: JSON.stringify(a), newVal: JSON.stringify(b) })
      return diffs
    }
    if (a !== null && typeof a === 'object' && b !== null && typeof b === 'object') {
      const aObj = a as Record<string, unknown>
      const bObj = b as Record<string, unknown>
      const allKeys = new Set([...Object.keys(aObj), ...Object.keys(bObj)])
      for (const key of allKeys) {
        const kp = path ? `${path}.${key}` : key
        if (!(key in aObj)) {
          diffs.push({ path: kp, type: 'added', newVal: JSON.stringify(bObj[key]) })
        } else if (!(key in bObj)) {
          diffs.push({ path: kp, type: 'removed', oldVal: JSON.stringify(aObj[key]) })
        } else {
          diffs.push(...computeDiff(aObj[key], bObj[key], kp))
        }
      }
    } else if (a !== b) {
      diffs.push({ path: path || '$', type: 'changed', oldVal: JSON.stringify(a), newVal: JSON.stringify(b) })
    }
    return diffs
  }

  const lineNumbers = input.split('\n').map((_, i) => i + 1)

  return (
    <div className="app">
      <header className="header">
        <h1>{'{ } '}JSON Formatter</h1>
        <span className="subtitle">Format, validate, explore & diff JSON</span>
      </header>

      <div className="tabs">
        <button className={tab === 'formatted' ? 'tab active' : 'tab'} onClick={() => setTab('formatted')}>Format</button>
        <button className={tab === 'tree' ? 'tab active' : 'tab'} onClick={() => setTab('tree')}>Tree View</button>
        <button className={tab === 'diff' ? 'tab active' : 'tab'} onClick={() => setTab('diff')}>Diff</button>
      </div>

      {tab !== 'diff' ? (
        <div className="main-layout">
          <div className="panel input-panel">
            <div className="panel-header">
              <span>Input</span>
              <div className="panel-actions">
                <select value={indent} onChange={e => setIndent(Number(e.target.value))}>
                  <option value={2}>2 spaces</option>
                  <option value={4}>4 spaces</option>
                </select>
                <button onClick={handleFormat} disabled={!result.formatted}>Format</button>
                <button onClick={handleMinify} disabled={result.parsed === null}>Minify</button>
                <button onClick={handleClear}>Clear</button>
              </div>
            </div>
            <div className="editor-wrap">
              <div className="line-numbers">
                {lineNumbers.map(n => (
                  <div key={n} className={errorLine === n ? 'line-num error-line' : 'line-num'}>{n}</div>
                ))}
              </div>
              <textarea
                className="editor"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Paste your JSON here..."
                spellCheck={false}
              />
            </div>
            {result.error && (
              <div className="error-bar">
                <span className="error-icon">!</span>
                {result.error}
                {errorLine && <span className="error-line-num">Line {errorLine}</span>}
              </div>
            )}
            {!result.error && input.trim() && (
              <div className="success-bar">Valid JSON</div>
            )}
          </div>

          <div className="panel output-panel">
            <div className="panel-header">
              <span>{tab === 'formatted' ? 'Formatted Output' : 'Tree View'}</span>
              <div className="panel-actions">
                <button onClick={handleCopy}>{copied ? 'Copied!' : 'Copy'}</button>
              </div>
            </div>
            {tab === 'formatted' ? (
              <pre className="output">{result.formatted || ''}</pre>
            ) : (
              <div className="tree-container">
                {result.parsed !== null ? (
                  <>
                    {pathCopied && <div className="path-toast">Copied: {pathCopied}</div>}
                    <TreeView data={result.parsed} onPathClick={handlePathClick} />
                  </>
                ) : (
                  <div className="empty-state">Fix JSON errors to see tree view</div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="diff-layout">
          <div className="diff-panel">
            <div className="panel-header"><span>Left JSON</span></div>
            <textarea
              className="editor diff-editor"
              value={diffLeft}
              onChange={e => setDiffLeft(e.target.value)}
              placeholder="Paste first JSON..."
              spellCheck={false}
            />
          </div>
          <div className="diff-panel">
            <div className="panel-header"><span>Right JSON</span></div>
            <textarea
              className="editor diff-editor"
              value={diffRight}
              onChange={e => setDiffRight(e.target.value)}
              placeholder="Paste second JSON..."
              spellCheck={false}
            />
          </div>
          <div className="diff-result">
            <div className="panel-header"><span>Differences</span></div>
            {diffLeft && diffRight ? (
              (() => {
                const dr = diffResult()
                if (dr.error) return <div className="error-bar">{dr.error}</div>
                const diffs = computeDiff(dr.left, dr.right)
                if (diffs.length === 0) return <div className="success-bar">Objects are identical</div>
                return (
                  <div className="diff-list">
                    {diffs.map((d, i) => (
                      <div key={i} className={`diff-item diff-${d.type}`}>
                        <span className="diff-path">{d.path}</span>
                        <span className="diff-type">{d.type}</span>
                        {d.oldVal && <span className="diff-old">{d.oldVal}</span>}
                        {d.type === 'changed' && <span className="diff-arrow">&rarr;</span>}
                        {d.newVal && <span className="diff-new">{d.newVal}</span>}
                      </div>
                    ))}
                  </div>
                )
              })()
            ) : (
              <div className="empty-state">Paste JSON on both sides to compare</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
