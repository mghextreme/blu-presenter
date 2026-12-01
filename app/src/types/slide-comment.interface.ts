/**
 * A song comment shown to the controller operator, never projected. It sits
 * before the slide content at `beforeContent`, or after all of it when
 * `beforeContent` equals the content length.
 */
export interface ISlideComment {
  text: string;
  beforeContent: number;
}
