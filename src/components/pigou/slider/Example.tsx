import './tokens/themes.css';
import Slider from './slider';

export default function Example() {
  return <Slider label="阈值" defaultValue={50} min={0} max={100} />;
}