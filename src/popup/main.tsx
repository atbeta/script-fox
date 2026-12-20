import { render } from 'preact';
import { Popup } from './Popup';
import { initTheme } from '../shared/theme';
import '../styles/theme.css';

void initTheme();
render(<Popup />, document.getElementById('app')!);
