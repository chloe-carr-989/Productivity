import { CLASS_GROUPS, classTerm } from "./classes";

// <option> list for class dropdowns. With `terms`, only those terms are listed and
// term headings appear only when there's more than one. `value` is always kept listed
// so a select never shows a class it has no option for.
export default function ClassOptions({ terms, value }) {
  const groups = terms
    ? CLASS_GROUPS.filter(({ term }) => terms.includes(term) || term === classTerm(value))
    : CLASS_GROUPS;
  const renderOptions = (classes) => classes.map((c) => <option key={c} value={c}>{c}</option>);

  if (groups.length === 1) return renderOptions(groups[0].classes);
  return groups.map(({ term, classes }) => (
    <optgroup key={term} label={term}>
      {renderOptions(classes)}
    </optgroup>
  ));
}
