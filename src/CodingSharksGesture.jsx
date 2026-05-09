import { useEffect, useRef, useState } from 'react'
import './CodingSharksGesture.css'

const WORDS = ['SHARKS', 'CODE', 'HIRED', 'BUILD', 'INDORE', 'AI']

const WORD_ENTRIES = [
  { word: 'SHARKS', label: 'Sharks' },
  { word: 'CODE', label: 'Code' },
  { word: 'HIRED', label: 'Hired' },
  { word: 'BUILD', label: 'Build' },
  { word: 'INDORE', label: 'Indore' },
  { word: 'AI', label: 'AI' },
]

const HAND_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
]

const JOINT_IDX = [0, 4, 8, 12, 16, 20]

const TIPS = [
  '🦈 Raise both hands to scatter particles',
  '✋ Push slowly — particles resist your hands',
  '🎯 Switch words using buttons below',
  '🔴 Record screen for Instagram Reels',
]

class Particle {
  constructor(target, W, H) {
    this.target = target
    this.x = Math.random() * W
    this.y = Math.random() * H
    this.lx = this.x
    this.ly = this.y
    this.vx = (Math.random() - 0.5) * 8
    this.vy = (Math.random() - 0.5) * 8
    this.size = 1.4 + Math.random() * 1.8
    this.alpha = 0.6 + Math.random() * 0.4
    this.noise = Math.random() * Math.PI * 2
    this.ns = 0.012 + Math.random() * 0.016
    const r = Math.random()
    this.colorShift = r < 0.6 ? 0 : r < 0.8 ? 1 : 2
  }

  scatter() {
    this.vx += (Math.random() - 0.5) * 20
    this.vy += (Math.random() - 0.5) * 20
  }

  update(hands, W, H) {
    this.lx = this.x
    this.ly = this.y

    const dx = this.target.x - this.x
    const dy = this.target.y - this.y
    this.vx += dx * 0.055
    this.vy += dy * 0.055

    this.noise += this.ns
    this.vx += Math.cos(this.noise) * 0.28
    this.vy += Math.sin(this.noise) * 0.28

    for (const hand of hands) {
      for (let i = 0; i < hand.length; i += 2) {
        const lm = hand[i]
        const hx = (1 - lm.x) * W
        const hy = lm.y * H
        const ox = this.x - hx
        const oy = this.y - hy
        const dist = Math.hypot(ox, oy) || 0.0001
        const R = 150
        if (dist < R) {
          const f = ((R - dist) / R) * 16
          this.vx += (ox / dist) * f
          this.vy += (oy / dist) * f
        }
      }
    }

    this.vx *= 0.86
    this.vy *= 0.86
    this.x += this.vx
    this.y += this.vy

    if (this.x < 0) this.x = 0
    if (this.y < 0) this.y = 0
    if (this.x > W) this.x = W
    if (this.y > H) this.y = H
  }

  draw(ctx) {
    const speed = Math.hypot(this.vx, this.vy)
    const fast = speed > 3.5
    let r
    let g
    let b
    if (this.colorShift === 0) {
      r = 255
      g = 107
      b = 53
    } else if (this.colorShift === 1) {
      r = 255
      g = 45
      b = 35
    } else {
      r = 255
      g = 180
      b = 0
    }

    const drawR = fast ? this.size * 1.4 : this.size

    if (fast) {
      ctx.strokeStyle = `rgba(${r},${g},${b},${Math.min(0.38, this.alpha * 0.45)})`
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(this.lx, this.ly)
      ctx.lineTo(this.x, this.y)
      ctx.stroke()
    }

    ctx.fillStyle = `rgba(${r},${g},${b},${this.alpha})`
    ctx.beginPath()
    ctx.arc(this.x, this.y, drawR, 0, Math.PI * 2)
    ctx.fill()
  }
}

function buildTargets(word, W, H) {
  const oc = document.createElement('canvas')
  oc.width = W
  oc.height = H
  const octx = oc.getContext('2d')
  const fontSize = Math.min(W * 0.28, H * 0.38, 280)
  octx.font = `900 ${fontSize}px "Orbitron","Arial Black",monospace`
  octx.textAlign = 'center'
  octx.textBaseline = 'middle'
  octx.fillStyle = '#fff'
  octx.fillText(word, W / 2, H / 2)

  const step = Math.max(5, Math.floor(W / 220))
  const data = octx.getImageData(0, 0, W, H).data
  const pts = []
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const i = (y * W + x) * 4
      if (data[i + 3] > 100) pts.push({ x, y })
    }
  }
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pts[i], pts[j]] = [pts[j], pts[i]]
  }
  return pts
}

export function CodingSharksGesture() {
  const [activeWord, setActiveWord] = useState('SHARKS')
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const statusDivRef = useRef(null)
  const pcElRef = useRef(null)
  const hcElRef = useRef(null)
  const tipElRef = useRef(null)
  const switchWordRef = useRef(() => {})

  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    const statusDiv = statusDivRef.current
    const pcEl = pcElRef.current
    const hcEl = hcElRef.current
    const tipEl = tipElRef.current
    if (!video || !canvas || !statusDiv || !pcEl || !hcEl || !tipEl) return

    const ctx = canvas.getContext('2d')
    let W = window.innerWidth
    let H = window.innerHeight
    let t = 0
    const particles = []
    let targetPoints = []
    const currentWordRef = { current: 'SHARKS' }
    let transitioning = false
    let lastHandTime = 0
    let mpReady = false
    let mpHands = null
    let pumping = false
    let statusHidden = false
    let rafId = 0
    let autoCycleTimer = null
    let tipTimeoutIn = null
    let tipTimeoutOut = null
    let tipCycleTimer = null
    let streamRef = null
    let pumpCancelled = false
    let pumpTimeoutId = null

    const ambient = Array.from({ length: 40 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.0014,
      vy: (Math.random() - 0.5) * 0.0014,
      r: 0.3 + Math.random() * 1.1,
      a: 0.02 + Math.random() * 0.07,
    }))

    function hideStatus(fast) {
      if (statusHidden) return
      statusHidden = true
      statusDiv.style.transition = fast ? 'opacity 0.6s' : 'opacity 2s'
      statusDiv.style.opacity = '0'
    }

    function rebuildParticles() {
      const count = Math.min(
        1800,
        Math.max(targetPoints.length || 600, 600),
      )
      if (particles.length === 0) {
        for (let i = 0; i < count; i++) {
          const targ = targetPoints[i % targetPoints.length]
          particles.push(new Particle(targ, W, H))
        }
      } else {
        while (particles.length > count) particles.pop()
        while (particles.length < count) {
          const targ = targetPoints[particles.length % targetPoints.length]
          particles.push(new Particle(targ, W, H))
        }
        for (let i = 0; i < particles.length; i++) {
          particles[i].target = targetPoints[i % targetPoints.length]
        }
      }
      pcEl.textContent = String(particles.length)
    }

    function buildTargetsForWord(word) {
      targetPoints = buildTargets(word, W, H)
    }

    function resize() {
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = W
      canvas.height = H
      for (const d of ambient) {
        d.x = Math.random() * W
        d.y = Math.random() * H
      }
      buildTargetsForWord(currentWordRef.current)
      rebuildParticles()
    }

    function scatterParticles() {
      for (const p of particles) p.scatter()
    }

    function switchWord(word) {
      if (transitioning || word === currentWordRef.current) return
      transitioning = true
      currentWordRef.current = word
      setActiveWord(word)
      scatterParticles()
      setTimeout(() => {
        buildTargetsForWord(word)
        rebuildParticles()
        transitioning = false
      }, 350)
    }

    function drawAmbient() {
      for (const d of ambient) {
        d.x = (d.x + d.vx * W + W) % W
        d.y = (d.y + d.vy * H + H) % H
        ctx.fillStyle = `rgba(255,107,53,${d.a})`
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function drawScanline() {
      const L = 50
      const c = 'rgba(255,107,53,0.15)'
      ctx.strokeStyle = c
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(12, 12 + L)
      ctx.lineTo(12, 12)
      ctx.lineTo(12 + L, 12)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(W - 12 - L, 12)
      ctx.lineTo(W - 12, 12)
      ctx.lineTo(W - 12, 12 + L)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(12, H - 12 - L)
      ctx.lineTo(12, H - 12)
      ctx.lineTo(12 + L, H - 12)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(W - 12, H - 12 - L)
      ctx.lineTo(W - 12, H - 12)
      ctx.lineTo(W - 12 - L, H - 12)
      ctx.stroke()
    }

    function drawHands(hands) {
      for (const hand of hands) {
        ctx.strokeStyle = 'rgba(255,107,53,0.3)'
        ctx.lineWidth = 1
        for (const [a, b] of HAND_CONNECTIONS) {
          const la = hand[a]
          const lb = hand[b]
          ctx.beginPath()
          ctx.moveTo((1 - la.x) * W, la.y * H)
          ctx.lineTo((1 - lb.x) * W, lb.y * H)
          ctx.stroke()
        }
        JOINT_IDX.forEach((idx, j) => {
          const lm = hand[idx]
          const x = (1 - lm.x) * W
          const y = lm.y * H
          const pulse = 1 + 0.12 * Math.sin(t * 0.07 + j * 0.9)
          const baseR = 4 * pulse
          ctx.strokeStyle = 'rgba(255,180,0,0.08)'
          ctx.lineWidth = 7
          ctx.beginPath()
          ctx.arc(x, y, baseR + 5, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = 'rgba(255,149,0,0.85)'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(x, y, baseR, 0, Math.PI * 2)
          ctx.stroke()
          ctx.fillStyle = idx === 0 ? '#ffb300' : '#ff6b35'
          ctx.beginPath()
          ctx.arc(x, y, baseR * 0.45, 0, Math.PI * 2)
          ctx.fill()
        })
      }
    }

    let handLandmarks = []

    function render() {
      t++
      if (video.readyState >= 2) {
        ctx.save()
        ctx.translate(W, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(video, 0, 0, W, H)
        ctx.restore()
      } else {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, W, H)
      }

      const vg = ctx.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.12,
        W / 2,
        H / 2,
        Math.max(W, H) * 0.72,
      )
      vg.addColorStop(0, 'rgba(0,0,0,0)')
      vg.addColorStop(1, 'rgba(0,0,0,0.75)')
      ctx.fillStyle = vg
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = 'rgba(0,0,0,0.06)'
      ctx.fillRect(0, 0, W, H)

      drawAmbient()
      drawScanline()

      for (const p of particles) {
        p.update(handLandmarks, W, H)
        p.draw(ctx)
      }

      if (handLandmarks.length > 0) drawHands(handLandmarks)

      ctx.globalAlpha = 1

      pcEl.textContent = String(particles.length)
      hcEl.textContent = String(handLandmarks.length)

      rafId = requestAnimationFrame(render)
    }

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        streamRef = stream

        video.muted = true
        video.playsInline = true
        video.setAttribute('playsinline', '')
        video.setAttribute('webkit-playsinline', '')
        video.setAttribute('autoplay', '')

        video.srcObject = stream

        await new Promise((resolve, reject) => {
          video.onloadedmetadata = () => resolve()
          video.onerror = (e) => reject(e)
          setTimeout(resolve, 3000)
        })

        try {
          await video.play()
        } catch (playErr) {
          console.warn('play() warning (may be fine):', playErr)
        }

        const st = document.getElementById('status-text')
        const ss = document.getElementById('status-sub')
        if (st) st.textContent = '🦈 MOVE YOUR HANDS'
        if (ss) ss.textContent = 'Particles respond to your gestures'
        setTimeout(() => hideStatus(false), 3000)
        return true
      } catch (e) {
        console.error('Camera error:', e)
        let msg = 'Camera Access Needed'
        let sub = 'Click allow when browser asks for camera permission'
        if (e.name === 'NotAllowedError')
          sub = 'Permission denied — check browser/OS camera settings'
        else if (e.name === 'NotFoundError')
          sub = 'No camera found on this device'
        else if (e.name === 'NotReadableError')
          sub = 'Camera in use by another app — close it and refresh'
        const st = document.getElementById('status-text')
        const ss = document.getElementById('status-sub')
        if (st) st.textContent = '⚠️ ' + msg
        if (ss) ss.textContent = sub
        return false
      }
    }

    async function pumpFrames() {
      if (!mpReady || pumping) return
      pumping = true
      const loop = async () => {
        if (pumpCancelled) {
          pumping = false
          return
        }
        if (video.readyState >= 2 && !video.paused) {
          try {
            await mpHands.send({ image: video })
          } catch (_) {
            /* ignore frame errors */
          }
        }
        pumpTimeoutId = setTimeout(loop, 50)
      }
      loop()
    }

    function initMP() {
      const Hands = window.Hands
      if (!Hands) {
        console.error('MediaPipe Hands not loaded')
        return
      }
      mpHands = new Hands({
        locateFile: (f) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
      })
      mpHands.setOptions({
        maxNumHands: 2,
        modelComplexity: 0,
        minDetectionConfidence: 0.65,
        minTrackingConfidence: 0.55,
      })
      mpHands.onResults((r) => {
        handLandmarks = r.multiHandLandmarks || []
        if (handLandmarks.length > 0) {
          lastHandTime = Date.now()
          hideStatus(true)
        }
      })
      mpHands
        .initialize()
        .then(() => {
          mpReady = true
          pumpFrames()
        })
        .catch(() => {
          mpReady = false
        })
    }

    let tipIndex = 0
    function showTip() {
      tipEl.textContent = TIPS[tipIndex % TIPS.length]
      tipIndex++
      tipEl.style.opacity = '1'
      clearTimeout(tipTimeoutOut)
      tipTimeoutOut = setTimeout(() => {
        tipEl.style.opacity = '0'
      }, 3000)
    }

    function onResize() {
      resize()
    }

    window.addEventListener('resize', onResize)

    resize()
    render()
    startCamera().then((ok) => {
      if (ok) initMP()
    })

    tipTimeoutIn = setTimeout(() => {
      showTip()
      tipCycleTimer = setInterval(showTip, 6000)
    }, 5000)

    let wIdx = 0
    autoCycleTimer = setInterval(() => {
      if (Date.now() - lastHandTime < 5000) return
      wIdx = (wIdx + 1) % WORDS.length
      switchWord(WORDS[wIdx])
    }, 4000)

    const origSwitchWord = switchWord
    function switchWordSyncIdx(word) {
      const idx = WORDS.indexOf(word)
      if (idx >= 0) wIdx = idx
      origSwitchWord(word)
    }
    switchWordRef.current = switchWordSyncIdx

    return () => {
      pumpCancelled = true
      if (pumpTimeoutId) clearTimeout(pumpTimeoutId)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(rafId)
      clearInterval(autoCycleTimer)
      clearTimeout(tipTimeoutIn)
      clearTimeout(tipTimeoutOut)
      clearInterval(tipCycleTimer)
      if (streamRef) {
        streamRef.getTracks().forEach((tr) => tr.stop())
        streamRef = null
      }
      video.srcObject = null
      if (mpHands && typeof mpHands.close === 'function') {
        mpHands.close()
      }
      switchWordRef.current = () => {}
    }
  }, [])

  return (
    <>
      <video
        ref={videoRef}
        id="webcam"
        autoPlay
        muted
        playsInline
        webkit-playsinline=""
        style={{
          position: 'fixed',
          top: -9999,
          left: -9999,
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
      <div id="vignette" aria-hidden />
      <div id="colorgrade" aria-hidden />
      <canvas ref={canvasRef} id="main" />

      <div id="ui-layer">
        <div id="logo">
          <span id="logo-emoji" aria-hidden>
            🦈
          </span>
          <span id="logo-text">Coding Sharks</span>
        </div>

        <div id="badge">Indore&apos;s #1 Coding Institute</div>
        <div id="mode-pill">⬡ GESTURE ACTIVE</div>

        <div id="status" ref={statusDivRef}>
          <p id="status-text">Initializing camera...</p>
          <p id="status-sub">
            Allow access · Move your hands to control particles
          </p>
        </div>

        <div id="tip" ref={tipElRef} role="status" />

        <div id="hud">
          <div>
            PARTICLES: <span id="pc" ref={pcElRef}>
              0
            </span>
          </div>
          <div>
            HANDS: <span id="hc" ref={hcElRef}>
              0
            </span>
          </div>
          <div>RATING: 4.9 ★</div>
          <div>PLACED: Accenture · CSI</div>
        </div>

        <div id="stats-strip">
          <div className="stat">
            <span className="stat-num">5,000+</span>
            <span className="stat-label">Active Students</span>
          </div>
          <div className="stat">
            <span className="stat-num">4.9★</span>
            <span className="stat-label">Google Rating</span>
          </div>
          <div className="stat">
            <span className="stat-num">+200%</span>
            <span className="stat-label">Salary Growth</span>
          </div>
        </div>

        <div id="tagline">
          <p id="tagline-main">Dive Deep · Build Real · Get Hired</p>
          <p id="tagline-url">thecodingsharks.in · Bhawarkua, Indore</p>
        </div>

        <div id="word-switcher">
          {WORD_ENTRIES.map(({ word, label }) => (
            <button
              key={word}
              type="button"
              className={`word-btn${activeWord === word ? ' active' : ''}`}
              onClick={() => switchWordRef.current(word)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
