/**
 * What a right-to-left page (`page-direction`, or `language="ar"`) needs beyond the start/end properties
 * the other styles use. `:dir(rtl)` goes by the `dir` attributes, so it is true inside the elements too.
 */
import { css } from "lit";

export default css`
  /* Inherited, so a text that runs left to right still starts at the right, in line with the others */
  [dir='rtl'] {
    text-align: right;
  }

  /*
   * The spec can be in another language than the page. Each of its texts, and each value typed in, gets the
   * direction of its own words: else "/pet" reads "pet/", and an English sentence has its full stop in front.
   */
  :is(
      .m-markdown,
      .m-markdown-small,
      .rapidoc-heading,
      .header-title,
      .summary,
      .descr,
      .path,
      .spec-text,
      .tag-operations-summary,
      .tag-list-description,
      .td-auto-value,
      input,
      .m-markdown *,
      .m-markdown-small *
    ):dir(rtl) {
    unicode-bidi: plaintext;
  }

  /* Browsers give a field its own alignment, so this one is not inherited */
  input:dir(rtl) {
    text-align: right;
  }

  /* Code is always left to right, and so is the address of a request, like the address bar of a browser */
  :is(pre, textarea, .td-url):dir(rtl) {
    direction: ltr;
    text-align: left;
    unicode-bidi: normal;
  }
`;
