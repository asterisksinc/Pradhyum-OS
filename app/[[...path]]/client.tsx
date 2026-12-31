'use client'; import dynamic from 'next/dynamic'; import { serverBackend } from '../../ui/backend-server';
const App = dynamic(() => import('../../ui/app'), { ssr: false, loading: () => <div className="boot" role="status"><p className="sub">Loading your day</p></div> }); export default function Client() { return <App backend={serverBackend} />; }
