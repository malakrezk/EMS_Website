import { images } from '../constants/images'

/**
 * The founder's interview about artificial intelligence, on EMS's YouTube channel: https://www.youtube.com/watch?v=_xLHsVvXjvE.
 * The Home page shows it as its featured podcast and the About page as its featured interview.
 */
export const founderInterview = {
  youtubeId: '_xLHsVvXjvE',
  /** The video's preview picture, copied from EMS's own channel so that showing it asks nothing of YouTube. */
  poster: images.aboutInterviewPoster,
} as const
