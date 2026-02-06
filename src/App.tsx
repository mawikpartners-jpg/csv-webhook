import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Play, Video } from 'lucide-react';

const WEBHOOK_URL = 'https://n8n.procesflow.pl/webhook-test/c3a0cd8d-5382-4e0a-b063-caf91f00764c';
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [startingScenario, setStartingScenario] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [status, setStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setStatus({ type: null, message: '' });

    if (!file) {
      return;
    }

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setStatus({
        type: 'error',
        message: 'Proszę wybrać plik w formacie CSV.'
      });
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setStatus({
        type: 'error',
        message: 'Rozmiar pliku przekracza maksymalny limit 10MB.'
      });
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleStartScenario = async () => {
    if (!selectedFile) {
      setStatus({
        type: 'error',
        message: 'Proszę wybrać plik do przesłania.'
      });
      return;
    }

    setStartingScenario(true);
    setUploadProgress(0);
    setStatus({ type: null, message: '' });

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(progress);
        }
      });

      const uploadPromise = new Promise<void>((resolve, reject) => {
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Błąd serwera: ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Błąd połączenia sieciowego'));
        });

        xhr.addEventListener('abort', () => {
          reject(new Error('Przesyłanie zostało przerwane'));
        });

        xhr.open('POST', WEBHOOK_URL);
        xhr.send(formData);
      });

      await uploadPromise;

      setStatus({
        type: 'success',
        message: 'Scenariusz został pomyślnie uruchomiony!'
      });
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: error instanceof Error ? error.message : 'Wystąpił nieoczekiwany błąd podczas uruchamiania scenariusza.'
      });
    } finally {
      setStartingScenario(false);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 p-8">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <img
                src="/image.png"
                alt="Logo"
                className="h-32 w-auto object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="text-2xl font-bold mb-2" style={{ color: '#f1c876' }}>
              Prześlij plik CSV z leadami i wystartuj scenariusz
            </h1>
            <div className="text-gray-300 text-sm space-y-1">
              <p>1. Wybierz plik CSV do przesłania (maksymalnie 10MB)</p>
              <p>2. Kliknij przycisk "Wystartuj scenariusz"</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                onClick={handleButtonClick}
                disabled={startingScenario}
                className="w-full border-2 border-dashed border-gray-600 rounded-xl p-8 hover:border-[#f1c876] hover:bg-gray-700/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <Upload className="w-12 h-12 text-gray-500 group-hover:text-[#f1c876] mx-auto mb-3 transition-colors" />
                <p className="text-gray-200 font-medium mb-1">
                  Kliknij aby wybrać plik
                </p>
                <p className="text-gray-400 text-sm">
                  lub przeciągnij i upuść plik tutaj
                </p>
              </button>

              {selectedFile && (
                <div className="mt-4 p-4 bg-gray-700 border border-gray-600 rounded-lg flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-[#f1c876]" />
                    <div>
                      <p className="text-sm font-medium text-gray-100">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {startingScenario && uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Przesyłanie...</span>
                  <span className="font-medium" style={{ color: '#f1c876' }}>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress}%`, background: '#f1c876' }}
                  />
                </div>
              </div>
            )}

            {status.type && (
              <div
                className={`p-4 rounded-lg border flex items-start space-x-3 ${
                  status.type === 'success'
                    ? 'bg-yellow-950/30 border-yellow-700/50 text-yellow-200'
                    : 'bg-red-950/30 border-red-700 text-red-300'
                }`}
                style={status.type === 'success' ? { borderColor: '#f1c876', color: '#f1c876' } : {}}
              >
                {status.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                )}
                <p className="text-sm">{status.message}</p>
              </div>
            )}

            <button
              onClick={handleStartScenario}
              disabled={!selectedFile || startingScenario}
              className="w-full text-black font-semibold py-3 px-6 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg"
              style={{
                background: '#f1c876',
                boxShadow: '0 10px 15px -3px rgba(241, 200, 118, 0.3), 0 4px 6px -4px rgba(241, 200, 118, 0.3)'
              }}
              onMouseEnter={(e) => !(!selectedFile || startingScenario) && (e.currentTarget.style.background = '#e5ba68')}
              onMouseLeave={(e) => e.currentTarget.style.background = '#f1c876'}
            >
              {startingScenario ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Uruchamianie...</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  <span>Wystartuj scenariusz</span>
                </>
              )}
            </button>

            <div className="mt-8">
              <h2 className="text-center text-lg font-semibold mb-2" style={{ color: '#f1c876' }}>
                📹 Tutorial - Jak korzystać z systemu
              </h2>
              <p className="text-center text-sm text-gray-400 mb-3">
                Obejrzyj krótkie szkolenie pokazujące obsługę systemu wysyłki maili
              </p>
              <div className="rounded-xl overflow-hidden border-2 border-gray-600 bg-black">
                <video
                  controls
                  className="w-full"
                  preload="metadata"
                >
                  <source src="https://pub-fba33842c91c4b7c939f0b4496f120f7.r2.dev/Instrukcja%20do%20wysy%C5%82ki%20sms%C3%B3w.mp4" type="video/mp4" />
                  Twoja przeglądarka nie obsługuje odtwarzania wideo.
                </video>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-gray-400 text-xs mt-4">
          Stworzone przez:{' '}
          <a
            href="https://procesflow.pl/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
            style={{ color: '#f1c876' }}
          >
            Procesflow
          </a>
        </p>
      </div>
    </div>
  );
}

export default App;
