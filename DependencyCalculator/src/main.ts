/** The page's entry point: loads the styles and starts the app in the page's #app element. */
import './ui/styles.css';
import { App } from './ui/app';

const root = document.getElementById('app');
if (!root) throw new Error('The page is missing its <div id="app"> container.');
new App(root).start();
