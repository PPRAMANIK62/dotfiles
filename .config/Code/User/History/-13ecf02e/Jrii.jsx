import React from 'react';

function TestComponent() {
  return (
    <div style={{ padding: '20px', backgroundColor: '#f0f0f0', borderRadius: '8px' }}>
      <h1>Test Component - Version 2 (Updated!)</h1>
      <p>This component was updated to test hot reloading after AI edits. The reload should happen automatically!</p>
      <div style={{ color: 'green', fontWeight: 'bold' }}>✅ Hot reload test successful!</div>
      <button onClick={() => alert('Hello!')}>Click me</button>
    </div>
  );
}

export default TestComponent;
