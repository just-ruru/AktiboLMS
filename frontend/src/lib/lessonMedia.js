const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

/**
 * Convert IMAGE/VIDEO block content into a safe render descriptor. Returns
 * `{ kind, source }` for supported HTTP(S) URLs, or null for invalid input.
 */
export function getLessonMedia(blockType, content) {
  try {
    const url = new URL(content.trim())
    if (!['http:', 'https:'].includes(url.protocol)) return null

    if (blockType === 'IMAGE') {
      return { kind: 'image', source: url.href }
    }

    if (blockType !== 'VIDEO') return null

    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    let videoId = null
    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0]
    } else if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
      videoId =
        url.searchParams.get('v') ??
        url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ??
        null
    }

    if (videoId && YOUTUBE_ID_PATTERN.test(videoId)) {
      return {
        kind: 'embed',
        source: `https://www.youtube-nocookie.com/embed/${videoId}`,
      }
    }

    if (host === 'vimeo.com') {
      const vimeoId = url.pathname.match(/^\/(\d+)(?:\/|$)/)?.[1]
      if (vimeoId) {
        return { kind: 'embed', source: `https://player.vimeo.com/video/${vimeoId}` }
      }
    }

    return { kind: 'video', source: url.href }
  } catch {
    return null
  }
}
