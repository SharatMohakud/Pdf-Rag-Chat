'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface Doc {
    pageContent?: string,
    metadata?:
    {
        loc?: {
            pageNumber?: number;
        };
        source?: string

    };

}

interface IMessage {
    role: 'user' | 'assistant';
    content: string;
    documents?: Doc[];
    
}

export const ChatComponent: React.FC = () => {
    const [messages, setMessages] = React.useState<IMessage[]>([]);
    const [input, setInput] = React.useState<string>('');
    const messagesEndRef = React.useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    React.useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendChatMessage = async () => {
        setMessages (prevMessages => [...prevMessages, { role: 'user', content:input }]);
        const res = await fetch (`http://localhost:8000/chat?message=${input}`)
        const data = await res.json();
        setMessages( prevMessages => [...prevMessages, { role: 'assistant', content: data?.answer,documents:data.docs }]);
        console.log( data);
        setInput('');
    }
  return (
    <div className="flex flex-col h-screen bg-gray-50 p-4">
        <div className="flex-1 overflow-y-auto space-y-4 pb-4">   
            {messages.map((message, index) => (
                <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.role === 'user' 
                            ? 'bg-blue-500 text-white rounded-br-none' 
                            : 'bg-gray-200 text-gray-900 rounded-bl-none'
                    }`}>
                        <p className="text-sm">{message.content}</p>
                        {message.documents && message.documents.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-opacity-30 border-gray-400 text-xs">
                                <p className="font-semibold mb-1">Documents:</p>
                                {message.documents.map((doc, docIndex) => (
                                    <div key={docIndex} className="mb-1 p-1 bg-opacity-20 bg-gray-600 rounded">
                                        <p className="line-clamp-2">{doc.pageContent}</p>
                                        {doc.metadata?.source && (
                                            <p className="text-opacity-70">Source: {doc.metadata.source}</p>
                                        )}
                                        {doc.metadata?.loc?.pageNumber && (
                                            <p className="text-opacity-70">Page: {doc.metadata.loc.pageNumber}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            ))}
            <div ref={messagesEndRef} />
        </div>
        <div className="flex gap-2 mt-4">
          <Input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder="Type your query..."
            className="w-full"
          />
          <Button onClick={handleSendChatMessage} disabled={!input.trim()}>
            Send
          </Button>
        </div>
    </div>
  );
};

export default ChatComponent;