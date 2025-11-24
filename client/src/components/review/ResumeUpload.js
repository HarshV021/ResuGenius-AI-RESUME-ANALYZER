import React from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload } from 'lucide-react';

const ResumeUpload = ({ onDrop, loading }) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxFiles: 1,
    disabled: loading
  });

  return (
    <div className="text-center py-16">
      <div
        {...getRootProps()}
        className={`border-3 border-dashed rounded-2xl p-16 cursor-pointer transition-all ${
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
        } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-2xl font-bold text-gray-900 mb-2">
          {isDragActive ? 'Drop your resume here' : 'Upload Your Resume'}
        </h3>
        <p className="text-gray-600 mb-4">
          Drag & drop your resume, or click to browse
        </p>
        <p className="text-sm text-gray-500">
          Supports PDF and DOCX • Max 10MB
        </p>
      </div>
    </div>
  );
};

export default ResumeUpload;







