// Animaties van de startpagina en de artikels.
;(function () {
  'use strict'

  const html = document.documentElement
  const onScroll = []
  const onResize = []
  const onTilt = []
  let tilt = 0
  let frameId = 0
  let resizeTimer

  function motion() {
    return html.classList.contains('motion')
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max))
  }

  function easeInOut(progress) {
    return progress < 0.5
      ? 4 * progress ** 3
      : 1 - (2 - 2 * progress) ** 3 / 2
  }

  function all(selector, root) {
    return Array.from((root || document).querySelectorAll(selector))
  }

  function inView(element) {
    const rect = element.getBoundingClientRect()
    return rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth
  }

  // Bij snel scrollen werken we het scherm maar één keer per frame bij.
  function schedule() {
    if (frameId) return
    frameId = requestAnimationFrame(() => {
      frameId = 0
      onScroll.forEach((update) => update())
    })
  }

  function remeasure() {
    onResize.forEach((measure) => measure())
    schedule()
  }

  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(remeasure, 80)
  })
  addEventListener('pageshow', remeasure)

  function onceInView(elements, animate, options) {
    if (!elements.length) return
    if (!('IntersectionObserver' in window)) {
      elements.forEach(animate)
      return
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        animate(entry.target)
      }
    }, options)
    elements.forEach((element) => observer.observe(element))
  }

  // Meet de titel als geheel en per letter voor de animatie.
  function measureMast() {
    const title = document.querySelector('.mast-big, .mh-big')
    if (!title) return
    const text = (title.textContent || '').trim()
    if (!text) return

    function probe(split) {
      const sample = document.createElement('span')
      sample.setAttribute('aria-hidden', 'true')
      sample.style.cssText =
        'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;line-height:1;' +
        'font-family:var(--display);font-size:100px;font-weight:900;font-stretch:150%;letter-spacing:-0.01em'
      if (split) {
        text.split('').forEach((character) => {
          const letter = document.createElement('span')
          letter.style.display = 'inline-block'
          letter.textContent = character === ' ' ? ' ' : character
          sample.appendChild(letter)
        })
      } else {
        sample.textContent = text
      }
      document.body.appendChild(sample)
      const widthRatio = sample.getBoundingClientRect().width / 100
      sample.remove()
      return widthRatio
    }
    const plain = probe(false)
    const split = probe(true)
    if (plain > 1) html.style.setProperty('--mk', plain.toFixed(4))
    if (split > 1) html.style.setProperty('--mk-l', split.toFixed(4))
  }

  // De titel reageert op de muis en op aanraking.
  function masthead(root) {
    const header = root.querySelector('[data-mh]')
    if (!header) return
    const title = header.querySelector('[data-elastic]')
    const letters = all('.l', title)
    if (!motion()) {
      header.classList.add('is-in', 'is-live')
      return
    }
    let started = false

    function start() {
      if (started) return
      started = true
      requestAnimationFrame(() => {
        header.classList.add('is-in')
        setTimeout(() => {
          header.classList.add('is-live')
        }, 1350 + letters.length * 60)
      })
    }
    if (document.fonts) document.fonts.ready.then(start)
    else start()
    setTimeout(start, 1400)

    // je vinger (of muis) knijpt de letters samen
    let centers = []

    function measure() {
      centers = letters.map((letter) => {
        const rect = letter.getBoundingClientRect()
        return rect.left + rect.width / 2
      })
    }

    function squeeze(x) {
      if (!header.classList.contains('is-live')) return
      if (!centers.length) measure()
      const letterWidth = title.getBoundingClientRect().width / Math.max(letters.length, 1)
      letters.forEach((letter, index) => {
        const distance = (x - centers[index]) / (letterWidth * 1.2)
        const width = 150 - 94 * Math.exp(-distance * distance)
        letter.style.setProperty('--ws', width.toFixed(1) + '%')
      })
    }

    function release() {
      letters.forEach((letter) => {
        letter.style.removeProperty('--ws')
      })
      centers = []
    }
    title.addEventListener('pointerdown', (event) => {
      measure()
      squeeze(event.clientX)
    })
    title.addEventListener('pointermove', (event) => {
      squeeze(event.clientX)
    })
    title.addEventListener('pointerleave', release)
    title.addEventListener('pointercancel', release)
    title.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') release()
    })
  }

  // Op een telefoon volgt de glans de kanteling van het scherm.
  if ('DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    addEventListener('deviceorientation', (event) => {
      if (event.gamma == null || !motion()) return
      tilt = clamp(event.gamma / 35, -1, 1)
      onTilt.forEach((update) => update())
    })
  }

  // Het rek met covers
  function rack(root) {
    const track = root.querySelector('[data-rack]')
    if (!track) return
    const items = all('.rack-item', track)
    if (!items.length) return
    const links = items.map((item) => item.firstElementChild)
    const covers = links.map((link) => link.querySelector('.cv'))
    let centersX = []
    let step = 1
    let hoveredIndex = -1
    // groot scherm met muis: geen draaiend rek, gewoon naast elkaar
    const desktop = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)')

    const buttons = root.querySelector('.rack-btns')

    function measure() {
      centersX = items.map((item) => {
        return item.offsetLeft + item.offsetWidth / 2
      })
      // knoppen alleen tonen als er iets te schuiven valt
      if (buttons) buttons.hidden = track.scrollWidth <= track.clientWidth + 2
      step = items.length > 1 ? centersX[1] - centersX[0] : items[0].offsetWidth
      if (!step) step = 1
    }

    let rackFrame = 0

    function frame() {
      rackFrame = 0
      const mid = track.scrollLeft + track.clientWidth / 2
      items.forEach((item, index) => {
        const distance = (centersX[index] - mid) / step
        const absoluteDistance = Math.abs(distance)
        const direction = clamp(distance, -1, 1)
        const link = links[index]
        if (desktop.matches) {
          if (index !== hoveredIndex) {
            link.style.removeProperty('--ry')
            link.style.removeProperty('--rx')
            link.style.removeProperty('--tz')
            link.style.removeProperty('--sc')
            if (covers[index]) covers[index].style.setProperty('--fx', (0.5 + tilt * 0.35).toFixed(3))
          }
          item.style.zIndex = ''
          item.classList.add('is-center')
          return
        }
        if (motion() && index !== hoveredIndex) {
          link.style.setProperty('--ry', (-direction * 42).toFixed(2) + 'deg')
          link.style.setProperty('--tz', (-Math.min(absoluteDistance, 2) * 70).toFixed(1) + 'px')
          link.style.setProperty('--sc', (1 - Math.min(absoluteDistance, 1) * 0.1).toFixed(3))
        }
        item.style.zIndex = String(100 - Math.round(absoluteDistance * 10))
        item.classList.toggle('is-center', absoluteDistance < 0.5)
        if (covers[index] && index !== hoveredIndex) {
          covers[index].style.setProperty('--fx', clamp(0.5 - distance * 0.5 + tilt * 0.35, -0.6, 1.6).toFixed(3))
        }
      })
    }

    function update() {
      if (!rackFrame) rackFrame = requestAnimationFrame(frame)
    }

    track.addEventListener('scroll', update, { passive: true })
    desktop.addEventListener?.('change', update)
    onTilt.push(update)
    onResize.push(() => {
      measure()
      update()
    })
    measure()
    frame()

    function centerIndex() {
      const mid = track.scrollLeft + track.clientWidth / 2
      let closestIndex = 0
      let shortestDistance = Infinity
      centersX.forEach((center, index) => {
        const distance = Math.abs(center - mid)
        if (distance < shortestDistance) {
          shortestDistance = distance
          closestIndex = index
        }
      })
      return closestIndex
    }

    function goTo(index) {
      index = clamp(index, 0, items.length - 1)
      track.scrollTo({ left: centersX[index] - track.clientWidth / 2, behavior: motion() ? 'smooth' : 'auto' })
    }

    // tik op een cover die niet in het midden staat: eerst naar het midden schuiven
    links.forEach((link, index) => {
      link.addEventListener('click', (event) => {
        const mid = track.scrollLeft + track.clientWidth / 2
        if (!desktop.matches && Math.abs(centersX[index] - mid) > step * 0.35) {
          event.preventDefault()
          event.stopPropagation()
          goTo(index)
        }
      })
      link.addEventListener('keyup', (event) => {
        if (event.key === 'Tab' && !desktop.matches) goTo(index)
      })
    })
    const previous = root.querySelector('[data-rack-prev]')
    const next = root.querySelector('[data-rack-next]')
    previous?.addEventListener('click', () => goTo(centerIndex() - 1))
    next?.addEventListener('click', () => goTo(centerIndex() + 1))

    // met de muis: de cover kantelt en de folie volgt je
    covers.forEach((cover, index) => {
      if (!cover) return
      cover.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || !items[index].classList.contains('is-center') || !motion()) return
        hoveredIndex = index
        const rect = cover.getBoundingClientRect()
        const x = clamp((event.clientX - rect.left) / rect.width, 0, 1)
        const y = clamp((event.clientY - rect.top) / rect.height, 0, 1)
        cover.style.setProperty('--fx', x.toFixed(3))
        cover.style.setProperty('--fy', y.toFixed(3))
        links[index].style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg')
        if (desktop.matches) links[index].style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg')
      })
      cover.addEventListener('pointerleave', () => {
        hoveredIndex = -1
        cover.style.removeProperty('--fy')
        links[index].style.removeProperty('--rx')
        links[index].style.removeProperty('--ry')
        update()
      })
    })
  }

  // artikel: cover die openslaat, balk en leesvoortgang
  function opener(root) {
    const book = root.querySelector('[data-opener]')
    if (!book) return
    const toolbar = root.querySelector('.tb')
    const cover = book.querySelector('.op-front .cv')
    const body = root.querySelector('.ft-body')
    const progressBar = root.querySelector('.prog')
    let top = 0
    let range = 1
    let bodyTop = 0
    let bodyHeight = 1
    let screenHeight = innerHeight

    function measure() {
      screenHeight = innerHeight
      top = book.getBoundingClientRect().top + scrollY
      range = Math.max(1, book.offsetHeight - screenHeight)
      if (body) {
        const rect = body.getBoundingClientRect()
        bodyTop = rect.top + scrollY
        bodyHeight = Math.max(1, rect.height)
      }
    }

    function frame() {
      const y = scrollY
      if (motion()) {
        const progress = clamp((y - top) / (range * 0.8), 0, 1)
        const opening = easeInOut(progress)
        book.style.setProperty('--open', opening.toFixed(4))
        book.classList.toggle('is-open', opening > 0.15)
        // de folie glanst mee terwijl de cover opengaat
        if (cover) cover.style.setProperty('--fx', (0.35 + progress * 1.1 + tilt * 0.35).toFixed(3))
      }
      if (toolbar) toolbar.classList.toggle('is-solid', !motion() || y > top + range + screenHeight * 0.45 - 52)
      if (progressBar && body) {
        const fractionRead = (y + screenHeight * 0.6 - bodyTop) / bodyHeight
        progressBar.style.setProperty('--read', clamp(fractionRead, 0, 1).toFixed(4))
      }
    }
    onResize.push(measure)
    onScroll.push(frame)
    measure()
    frame()

    const hint = root.querySelector('[data-open]')
    hint?.addEventListener('click', (event) => {
      event.preventDefault()
      scrollTo({ top: top + range * 0.8, behavior: motion() ? 'smooth' : 'auto' })
    })
  }

  // <Route>: de lijn loopt mee met je scroll
  function routes(root) {
    all('[data-route]', root).forEach((figure) => {
      const rail = figure.querySelector('.route-rail')
      const stops = all('.route-stop', figure)
      let positions = []
      let railTop = 0
      let railHeight = 1
      function measure() {
        const rect = rail.getBoundingClientRect()
        railTop = rect.top + scrollY
        railHeight = Math.max(1, rect.height)
        positions = stops.map((stop) => {
          const dot = stop.querySelector('.route-dot').getBoundingClientRect()
          return dot.top + dot.height / 2 + scrollY - railTop
        })
      }
      function frame() {
        if (!motion()) return
        const progress = clamp((scrollY + innerHeight * 0.62 - railTop) / railHeight, 0, 1)
        figure.style.setProperty('--p', progress.toFixed(4))
        const fill = progress * railHeight
        stops.forEach((stop, index) => {
          stop.classList.toggle('is-on', positions[index] <= fill + 8)
        })
      }
      onResize.push(measure)
      onScroll.push(frame)
      measure()
      frame()
    })
  }

  // <Bon>: afvinken
  function bons(root) {
    if (!motion()) return
    all('[data-bon]', root).forEach((bon) => {
      const items = all('.bon-item', bon)
      const count = bon.querySelector('[data-bon-count]')
      let done = 0
      if (count) count.textContent = '0'
      onceInView(
        items,
        (item) => {
          item.classList.add('is-on')
          done++
          if (count) count.textContent = String(done)
        },
        { rootMargin: '0px 0px -16% 0px', threshold: 0.85 }
      )
    })
  }

  // <Getal>: doortellen
  function stats(root) {
    if (!motion()) return
    onceInView(
      all('[data-stat]', root),
      (element) => {
        element.classList.add('is-in')
      },
      { threshold: 0.55 }
    )
  }

  // Geef de zichtbare cover dezelfde naam voor en na het wisselen van pagina.
  let lastLink = null
  document.addEventListener('click', (event) => {
    lastLink = event.target.closest?.('a')
  }, true)

  addEventListener('pageswap', (event) => {
    if (!event.viewTransition) return

    const articleCover = document.querySelector('.pg--feature .op-front .cv')
    const clickedCover = lastLink?.querySelector('.cv')
    lastLink = null
    if (articleCover) articleCover.style.viewTransitionName = 'none'

    if (clickedCover && inView(clickedCover)) {
      clickedCover.style.viewTransitionName = 'cover'
      return
    }

    const url = event.activation?.entry?.url
    if (!url || !articleCover || !inView(articleCover)) return
    const toKiosk = ['/', '/blog', '/blog/'].includes(new URL(url).pathname)
    const opener = document.querySelector('[data-opener]')
    const progress = Number(opener.style.getPropertyValue('--open'))
    if (toKiosk && progress < 0.5) articleCover.style.viewTransitionName = 'cover'
  })

  function start() {
    const page = document.getElementById('pg') || document.body
    html.classList.add('mag-ready', 'js')
    measureMast()
    masthead(page)
    rack(page)
    opener(page)
    routes(page)
    bons(page)
    stats(page)
    schedule()

    document.fonts?.ready.then(() => {
      measureMast()
      remeasure()
    })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start)
  } else {
    start()
  }
})()
