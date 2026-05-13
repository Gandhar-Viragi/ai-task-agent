"use client";
import { useState } from "react";

export default function Home() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null); // Clear old results
    setLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data.output);
    } catch (err) {
      alert("Error: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white p-8 text-black">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-blue-600">AI Productivity Agent</h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block font-medium">What's on your mind?</label>
          <textarea 
            className="w-full p-4 border-2 border-gray-200 rounded-lg bg-white text-black focus:border-blue-500 outline-none transition-all" 
            rows={4} 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Example: I have a project sync at 2 PM regarding the website redesign..."
          />
          <button 
            disabled={loading || !input}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg disabled:bg-gray-400 transition-colors"
          >
            {loading ? "AI is thinking..." : "Generate Action Plan"}
          </button>
        </form>

        {result && (
          <div className="mt-10 p-6 border-2 border-green-100 rounded-xl bg-green-50 animate-in fade-in duration-500">
            <h2 className="text-xl font-bold text-green-800 mb-2">Goal Summary</h2>
            <p className="text-gray-700 mb-6 italic">"{result.summary}"</p>
            
            <h2 className="text-xl font-bold text-green-800 mb-2">Action Items</h2>
            <ul className="space-y-2 mb-6">
              {result.actionItems.map((item: any, i: number) => (
                <li key={i} className="flex justify-between p-2 bg-white rounded shadow-sm border border-green-200">
                  <span>{item.task}</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${
                    item.priority === 'High' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                  }`}>{item.priority}</span>
                </li>
              ))}
            </ul>

            <h2 className="text-xl font-bold text-green-800 mb-2">Next Steps</h2>
            <ul className="list-disc pl-5 space-y-1 text-gray-700">
              {result.nextSteps.map((step: string, i: number) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}