import React, { useState, useRef } from "react";
import { toBlob } from "html-to-image";

const sizeOptions = [
  {
    label: '24×36"',
    value: "24x36",
    mockup: "/mockups/livingroom_24x36.jpg",
    top: 23.8,
    left: 38.9,
    width: 26.5,
    height: 25.9,
  },
  {
    label: '36×48"',
    value: "36x48",
    mockup: "/mockups/livingroom_36x48.jpg",
    top: 18.6,
    left: 32.2,
    width: 39.1,
    height: 38.6,
  },
  {
    label: '60×84"',
    value: "60x84",
    mockup: "/mockups/livingroom_60x84.jpg",
    top: 5.4,
    left: 26,
    width: 52.5,
    height: 52.3,
  },
];

export default function CanvasMockupPage() {
  const [imageSrc, setImageSrc] = useState(null);
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [selectedSize, setSelectedSize] = useState(sizeOptions[1]);
  const [isDragging, setIsDragging] = useState(false);
  const [startDrag, setStartDrag] = useState({ x: 0, y: 0 });
  const [queuedSnapshots, setQueuedSnapshots] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingToQueue, setIsSavingToQueue] = useState(false);
  const [isUploadingAll, setIsUploadingAll] = useState(false);

  const previewRef = useRef();

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageSrc(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetTransform = () => {
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleDragStart = (e) => {
    setIsDragging(true);
    const clientX = e.type === "touchstart" ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === "touchstart" ? e.touches[0].clientY : e.clientY;
    setStartDrag({ x: clientX - offsetX, y: clientY - offsetY });
  };

  const handleDragMove = (e) => {
    if (!isDragging) return;
    const clientX = e.type === "touchmove" ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === "touchmove" ? e.touches[0].clientY : e.clientY;
    setOffsetX(clientX - startDrag.x);
    setOffsetY(clientY - startDrag.y);
  };

  const handleDragEnd = () => setIsDragging(false);

  const handleUploadToCloudinary = async () => {
    if (!previewRef.current) return;

    try {
      const blob = await toBlob(previewRef.current, {
        cacheBust: true,
        backgroundColor: "#fff",
      });

      if (!blob) {
        alert("Snapshot failed. Please try again.");
        return;
      }

      const formData = new FormData();
      formData.append("file", blob);
      formData.append("upload_preset", "Canvas-Preview");

      const response = await fetch(
        "https://api.cloudinary.com/v1_1/dctmaze9l/image/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (data.secure_url) {
        alert(`Uploaded to Cloudinary: ${data.secure_url}`);
      } else {
        alert("Upload failed. Please check your Cloudinary configuration.");
        console.error(data);
      }
    } catch (err) {
      console.error("html-to-image error:", err);
      alert("Snapshot failed. See console for details.");
    }
  };

  const handleQueueSnapshot = async () => {
    if (!previewRef.current) return;
    try {
      const blob = await toBlob(previewRef.current, {
        cacheBust: true,
        backgroundColor: "#fff",
      });
      if (!blob) {
        alert("Snapshot failed.");
        return;
      }
      const url = URL.createObjectURL(blob);
      setQueuedSnapshots((prev) => [
        ...prev,
        {
          imageBlob: blob,
          previewUrl: url,
          config: {
            selectedSize,
            scale,
            offsetX,
            offsetY,
          },
        },
      ]);
      alert("Snapshot saved to queue!");
    } catch (err) {
      console.error("Snapshot queue error:", err);
      alert("Snapshot failed.");
    }
  };

  const handleRemoveSnapshot = (index) => {
    setQueuedSnapshots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadAllQueued = async () => {
    if (queuedSnapshots.length === 0) {
      alert("No snapshots saved.");
      return;
    }
    const uploaded = [];
    for (const item of queuedSnapshots) {
      const formData = new FormData();
      formData.append("file", item.imageBlob);
      formData.append("upload_preset", "Canvas-Preview");
      const res = await fetch(
        "https://api.cloudinary.com/v1_1/dctmaze9l/image/upload",
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json();
      if (data.secure_url) {
        uploaded.push({ url: data.secure_url, config: item.config });
      } else {
        console.error("Upload failed for one item:", data);
      }
    }
    console.log("Uploaded Snapshots:", uploaded);
    alert(`${uploaded.length} snapshots uploaded successfully.`);
  };

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-12 px-4">
      <div className="max-w-6xl mx-auto space-y-12">
        <header className="text-center">
          <h1 className="text-5xl font-extrabold tracking-tight text-gray-900">
            Design Your Wall Art
          </h1>
          <p className="mt-4 text-lg text-gray-600 max-w-xl mx-auto">
            Upload your photo, preview it in a designer room setting, and create
            the perfect wall piece for your home.
          </p>
        </header>

        <div className="bg-white rounded-3xl shadow-2xl p-10 grid md:grid-cols-2 gap-10 border border-gray-200">
          <div className="space-y-6">
            {/* Upload & Controls */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Upload Your Photo
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Canvas Size
              </label>
              <select
                className="block w-full p-2.5 border border-gray-300 rounded-lg"
                onChange={(e) => {
                  const found = sizeOptions.find(
                    (s) => s.value === e.target.value
                  );
                  setSelectedSize(found);
                  resetTransform();
                }}
                value={selectedSize.value}
              >
                {sizeOptions.map((size) => (
                  <option key={size.value} value={size.value}>
                    {size.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Zoom & Offset Controls */}
            <div>
              <div className="flex justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Zoom
                </label>
                <span className="text-sm text-gray-500">
                  {scale.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="4"
                step="0.01"
                value={scale}
                onChange={(e) => setScale(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Move Horizontally
                </label>
                <span className="text-sm text-gray-500">{offsetX}px</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={offsetX}
                onChange={(e) => setOffsetX(parseInt(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Move Vertically
                </label>
                <span className="text-sm text-gray-500">{offsetY}px</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={offsetY}
                onChange={(e) => setOffsetY(parseInt(e.target.value))}
                className="w-full"
              />
            </div>
            <div className="flex flex-wrap gap-3 mt-4">
              {/* Action Buttons */}
              <button
                onClick={resetTransform}
                className="mt-4 inline-block bg-gray-200 text-gray-800 text-sm font-medium px-4 py-2 rounded hover:bg-gray-300 transition"
              >
                Reset Position
              </button>

              <button
                onClick={async () => {
                  setIsUploading(true);
                  await handleUploadToCloudinary();
                  setIsUploading(false);
                }}
                disabled={isUploading}
                className={`inline-block ml-2 bg-green-600 text-white text-sm font-medium px-4 py-2 rounded transition flex items-center justify-center gap-2 ${
                  isUploading
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-green-700"
                }`}
              >
                {isUploading ? (
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                ) : (
                  "Upload Snapshot to Cloudinary"
                )}
              </button>

              <button
                onClick={async () => {
                  setIsSavingToQueue(true);
                  await handleQueueSnapshot();
                  setIsSavingToQueue(false);
                }}
                disabled={isSavingToQueue}
                className={`inline-block mt-2 bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded transition flex items-center justify-center gap-2 ${
                  isSavingToQueue
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-blue-700"
                }`}
              >
                {isSavingToQueue ? (
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                ) : (
                  "Save This Size to Queue"
                )}
              </button>
            </div>
          </div>

          {/* Preview & Queue */}
          <div>
            <div
              ref={previewRef}
              className="relative w-full aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden shadow-xl border border-gray-300"
            >
              <img
                src={selectedSize.mockup}
                alt="Room Mockup"
                className="absolute w-full h-full object-cover"
              />
              {imageSrc && (
                <div
                  className="absolute overflow-hidden touch-none"
                  style={{
                    top: `${selectedSize.top}%`,
                    left: `${selectedSize.left}%`,
                    width: `${selectedSize.width}%`,
                    height: `${selectedSize.height}%`,
                    borderRadius: "2px",
                    boxShadow: "0 6px 20px rgba(0,0,0,0.3)",
                  }}
                  onMouseDown={handleDragStart}
                  onMouseMove={handleDragMove}
                  onMouseUp={handleDragEnd}
                  onMouseLeave={handleDragEnd}
                  onTouchStart={handleDragStart}
                  onTouchMove={handleDragMove}
                  onTouchEnd={handleDragEnd}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      width: "100%",
                      height: "100%",
                      transform: `translate(-50%, -50%) scale(${scale}) translate(${offsetX}px, ${offsetY}px)`,
                      transition: isDragging ? "none" : "all 0.3s ease",
                      cursor: isDragging ? "grabbing" : "grab",
                    }}
                  >
                    <img
                      src={imageSrc}
                      alt="Canvas Preview"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain", // fit full image inside
                        display: "block",
                        pointerEvents: "none",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {queuedSnapshots.length > 0 && (
              <div className="mt-6 space-y-4">
                <h2 className="text-lg font-semibold text-gray-800">
                  Saved Mockups
                </h2>
                {queuedSnapshots.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-3 bg-white border rounded-lg shadow-sm"
                  >
                    <img
                      src={item.previewUrl}
                      alt="Queued Preview"
                      className="w-20 h-14 object-cover rounded"
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-gray-700">
                        {item.config.selectedSize.label}
                      </div>
                      <div className="text-sm text-gray-500">
                        Zoom: {item.config.scale.toFixed(2)}× (max 4×) | X:{" "}
                        {item.config.offsetX}px | Y: {item.config.offsetY}px
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveSnapshot(index)}
                      className="text-red-600 hover:underline text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={async () => {
              setIsUploadingAll(true);
              await handleUploadAllQueued();
              setIsUploadingAll(false);
            }}
            disabled={isUploadingAll}
            className={`bg-black text-white px-8 py-4 text-lg font-semibold rounded-full shadow-lg transition-all flex items-center justify-center gap-3 mx-auto ${
              isUploadingAll
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-gray-900"
            }`}
          >
            {isUploadingAll ? (
              <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
            ) : (
              "Proceed to Deposit"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
