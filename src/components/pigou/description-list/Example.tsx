import './tokens/themes.css';
import DescriptionList from './description-list';

const items = [{ label: '状态', value: '已就绪' }, { label: '来源', value: '资料库' }];

export default function Example() {
  return <DescriptionList items={items} />;
}