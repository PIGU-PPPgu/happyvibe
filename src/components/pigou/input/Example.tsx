import './tokens/themes.css';
import { useState } from 'react';
import Input from './input';

export default function Example() {
  const [value, setValue] = useState('示例项目');
  return <Input label="项目名称" value={value} onChange={(event) => setValue(event.target.value)} />;
}