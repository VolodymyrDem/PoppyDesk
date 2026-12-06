import {renderToString} from 'react-dom/server';
import {App} from './App';
import {FAQ} from './content';

/** The page as HTML, for search engines and link previews to read before any script runs. */
export const render = () => renderToString(<App />);

/** The questions, as schema.org reads them. */
export const faqSchema = () => JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map(({q, a}) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a.endsWith(' on') ? `${a} GitHub.` : a}})),
});
