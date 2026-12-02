import './tokens/themes.css';
import NavigationMenu from './navigation-menu';

const items = [{ value: 'overview', label: '概览', href: '#overview' }, { value: 'data', label: '数据', children: [{ value: 'table', label: '表格', href: '#table' }] }];

export default function Example() {
  return <NavigationMenu items={items} defaultValue="overview" />;
}