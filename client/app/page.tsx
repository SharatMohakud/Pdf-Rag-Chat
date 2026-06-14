import FileUploadComponent from './components/file-upload';
import { ChatComponent } from './components/chat';

export default function Home() {
  return (
    <div className="min-h-screen w-screen flex">
      {/* Left Sidebar */}
      <div className="w-[30vw] min-h-screen p-4 flex items-center justify-center">
        <FileUploadComponent />
      </div>

      {/* Right Chat Section */}
      <div className="relative w-[70vw] min-h-screen border-l-2">
        <ChatComponent />
      </div>
    </div>
  );
}
