import { useRef, useState } from 'react';
import { bulkUploadLogs } from '../api/auditLogs.js';

export default function UploadModal({ onClose, onUploaded }) {
  const fileInputRef = useRef(null);
  const [status, setStatus] = useState(null); // { type: 'success'|'error', message }
  const [uploading, setUploading] = useState(false);

  async function handleFile(file) {
    if (!file) return;
    setUploading(true);
    setStatus(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const logs = Array.isArray(parsed) ? parsed : parsed.logs;
      if (!Array.isArray(logs)) {
        throw new Error('File must contain a JSON array of log records, or an object with a "logs" array.');
      }
      const result = await bulkUploadLogs(logs);
      setStatus({
        type: result.failedCount ? 'error' : 'success',
        message: result.failedCount
          ? `Inserted ${result.insertedCount}, ${result.failedCount} failed validation.`
          : `Inserted ${result.insertedCount} records successfully.`,
      });
      onUploaded();
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Bulk upload audit logs</h2>
        <p className="hint">
          Upload a JSON file containing an array of up to 10,000 log records, each with
          actor, role, action, resource, resourceType, ipAddress, region, severity, status, timestamp.
        </p>
        <div
          className="dropzone"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          {uploading ? 'Uploading…' : 'Click to choose a .json file, or drag it here'}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {status && <p className={`status-msg ${status.type}`}>{status.message}</p>}
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
