import './tokens/themes.css';
import SegmentedControl from './segmented-control';

export default function Example() {
  return <SegmentedControl items={[{ value: "group", label: "集团" }, { value: "school", label: "学校" }]} />;
}