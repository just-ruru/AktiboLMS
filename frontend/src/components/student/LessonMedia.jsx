import { getLessonMedia } from '../../lib/lessonMedia'

/**
 * Renders a lesson IMAGE or VIDEO block after URL normalization; invalid or
 * unsupported media URLs produce an actionable status message.
 */
export function LessonMedia({ block }) {
  const media = getLessonMedia(block.blockType, block.content)

  if (!media) {
    return (
      <p role="status" className="mt-3 font-display text-[12px] text-state-danger">
        This media URL is invalid. Ask your instructor to update it.
      </p>
    )
  }

  if (media.kind === 'image') {
    return (
      <img
        src={media.source}
        alt={block.title || 'Lesson image'}
        loading="lazy"
        className="mt-3 max-h-[480px] max-w-full rounded-[9px] object-contain"
      />
    )
  }

  if (media.kind === 'embed') {
    return (
      <iframe
        title={block.title || 'Lesson video'}
        src={media.source}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        className="mt-3 aspect-video w-full rounded-[9px] border-0"
      />
    )
  }

  return (
    <video controls preload="metadata" className="mt-3 w-full rounded-[9px]">
      <source src={media.source} />
      <a href={media.source} target="_blank" rel="noreferrer">
        Open video
      </a>
    </video>
  )
}
