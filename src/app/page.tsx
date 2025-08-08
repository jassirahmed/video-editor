"use client";

import { useReducer, useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Upload,
  Play,
  Pause,
  Camera,
  Download,
  Trash2,
  Eye,
  Video,
  Clock,
  ImageIcon,
  Timer,
  Settings,
  Grid3X3,
  List,
} from "lucide-react";

type State = {
  count: number;
  videoFile: File | null;
  videoUrl: string | null;
  screenshots: Screenshot[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  timerInterval: number;
  isTimerActive: boolean;
  lastCaptureTime: number;
};

type Screenshot = {
  id: string;
  timestamp: number;
  imageUrl: string;
  formattedTime: string;
};

type Action =
  | "INC"
  | "DEC"
  | "RESET"
  | { type: "SET_VIDEO"; payload: { file: File; url: string } }
  | { type: "ADD_SCREENSHOT"; payload: Screenshot }
  | { type: "REMOVE_SCREENSHOT"; payload: string }
  | { type: "SET_PLAYING"; payload: boolean }
  | { type: "SET_TIME"; payload: number }
  | { type: "SET_DURATION"; payload: number }
  | { type: "CLEAR_VIDEO" }
  | { type: "SET_TIMER_INTERVAL"; payload: number }
  | { type: "TOGGLE_TIMER"; payload: boolean }
  | { type: "SET_LAST_CAPTURE_TIME"; payload: number };

const reducer = (state: State, action: Action): State => {
  if (typeof action === "string") {
    switch (action) {
      case "INC":
        return { ...state, count: state.count + 1 };
      case "DEC":
        return { ...state, count: state.count - 1 };
      case "RESET":
        return { ...state, count: 0 };
      default:
        return state;
    }
  }

  switch (action.type) {
    case "SET_VIDEO":
      return {
        ...state,
        videoFile: action.payload.file,
        videoUrl: action.payload.url,
        screenshots: [],
        currentTime: 0,
        duration: 0,
        isPlaying: false,
        isTimerActive: false,
        lastCaptureTime: 0,
      };
    case "ADD_SCREENSHOT":
      return {
        ...state,
        screenshots: [...state.screenshots, action.payload],
      };
    case "REMOVE_SCREENSHOT":
      return {
        ...state,
        screenshots: state.screenshots.filter((s) => s.id !== action.payload),
      };
    case "SET_PLAYING":
      return { ...state, isPlaying: action.payload };
    case "SET_TIME":
      return { ...state, currentTime: action.payload };
    case "SET_DURATION":
      return { ...state, duration: action.payload };
    case "SET_TIMER_INTERVAL":
      return { ...state, timerInterval: action.payload };
    case "TOGGLE_TIMER":
      return { ...state, isTimerActive: action.payload };
    case "SET_LAST_CAPTURE_TIME":
      return { ...state, lastCaptureTime: action.payload };
    case "CLEAR_VIDEO":
      return {
        ...state,
        videoFile: null,
        videoUrl: null,
        screenshots: [],
        currentTime: 0,
        duration: 0,
        isPlaying: false,
        isTimerActive: false,
        lastCaptureTime: 0,
      };
    default:
      return state;
  }
};

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
};

export default function Home() {
  const [state, dispatch] = useReducer(reducer, {
    count: 0,
    videoFile: null,
    videoUrl: null,
    screenshots: [],
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    timerInterval: 5,
    isTimerActive: false,
    lastCaptureTime: 0,
  });

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [selectedScreenshot, setSelectedScreenshot] =
    useState<Screenshot | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((file: File) => {
    if (file && file.type.startsWith("video/")) {
      const url = URL.createObjectURL(file);
      dispatch({ type: "SET_VIDEO", payload: { file, url } });
      setUploadModalOpen(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const files = Array.from(e.dataTransfer.files);
      const videoFile = files.find((file) => file.type.startsWith("video/"));
      if (videoFile) {
        handleFileSelect(videoFile);
      }
    },
    [handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (state.isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      dispatch({ type: "SET_PLAYING", payload: !state.isPlaying });
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      dispatch({ type: "SET_TIME", payload: currentTime });

      if (state.isTimerActive && state.isPlaying) {
        const timeSinceLastCapture = currentTime - state.lastCaptureTime;
        if (timeSinceLastCapture >= state.timerInterval) {
          captureScreenshot(true);
          dispatch({ type: "SET_LAST_CAPTURE_TIME", payload: currentTime });
        }
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      dispatch({ type: "SET_DURATION", payload: videoRef.current.duration });
    }
  };

  const handleSeek = (value: number[]) => {
    if (videoRef.current) {
      videoRef.current.currentTime = value[0];
      dispatch({ type: "SET_TIME", payload: value[0] });
    }
  };

  const captureScreenshot = (isAutoCapture = false) => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const video = videoRef.current;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const imageUrl = URL.createObjectURL(blob);
            const screenshot: Screenshot = {
              id: Date.now().toString(),
              timestamp: state.currentTime,
              imageUrl,
              formattedTime: formatTime(state.currentTime),
            };
            dispatch({ type: "ADD_SCREENSHOT", payload: screenshot });
          }
        });
      }
    }
  };

  const downloadScreenshot = (screenshot: Screenshot) => {
    const link = document.createElement("a");
    link.href = screenshot.imageUrl;
    link.download = `screenshot-${screenshot.formattedTime}.png`;
    link.click();
  };

  const openPreview = (screenshot: Screenshot) => {
    setSelectedScreenshot(screenshot);
    setPreviewModalOpen(true);
  };

  const clearAllScreenshots = () => {
    state.screenshots.forEach((screenshot) => {
      dispatch({ type: "REMOVE_SCREENSHOT", payload: screenshot.id });
    });
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 transition-colors duration-300">
      <div className="container mx-auto px-4 py-6 space-y-6 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Video Editor Studio
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Upload, edit, and capture screenshots from your videos
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {state.videoUrl && (
              <Badge variant="outline" className="hidden sm:flex">
                {state.screenshots.length} screenshots
              </Badge>
            )}
          </div>
        </div>

        {/* Upload Section */}
        {!state.videoUrl && (
          <Card className="border-2 border-dashed border-slate-300 dark:border-slate-600 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm">
            <CardContent className="flex flex-col items-center justify-center py-12 px-6 space-y-4">
              <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                <Video className="w-10 h-10 text-slate-400 dark:text-slate-500" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  No video uploaded
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Upload a video to start editing and capturing screenshots
                </p>
              </div>
              <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="lg"
                    className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
                  >
                    <Upload className="w-5 h-5 mr-2" />
                    Upload Video
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Upload Video</DialogTitle>
                  </DialogHeader>
                  <div
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 ${
                      isDragOver
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20 scale-105"
                        : "border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500"
                    }`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                  >
                    <Upload className="w-12 h-12 mx-auto mb-4 text-slate-400 dark:text-slate-500" />
                    <p className="text-lg font-medium mb-2 text-slate-900 dark:text-slate-100">
                      Drag and drop your video here
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 mb-4">
                      or
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Browse Files
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file);
                      }}
                    />
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        )}

        {/* Video Player Section */}
        {state.videoUrl && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Video Player */}
            <div className="xl:col-span-2 space-y-4">
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg text-slate-900 dark:text-slate-100">
                    <Video className="w-5 h-5" />
                    Video Player
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="sm:hidden">
                      {state.screenshots.length}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => dispatch({ type: "CLEAR_VIDEO" })}
                    >
                      <Trash2 className="w-4 h-4 sm:mr-2" />
                      <span className="hidden sm:inline">Clear</span>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                    <video
                      ref={videoRef}
                      src={state.videoUrl}
                      className="w-full h-full object-contain"
                      onTimeUpdate={handleTimeUpdate}
                      onLoadedMetadata={handleLoadedMetadata}
                    />
                    <canvas ref={canvasRef} className="hidden" />
                  </div>

                  {/* Video Controls */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={togglePlayPause}
                          className="w-10 h-10 p-0"
                        >
                          {state.isPlaying ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </Button>
                        <span className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatTime(state.currentTime)} /{" "}
                          {formatTime(state.duration)}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => captureScreenshot(false)}
                        className="sm:ml-auto"
                      >
                        <Camera className="w-4 h-4 mr-2" />
                        Screenshot
                      </Button>
                    </div>

                    {/* Timer Controls */}
                    <Card className="bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <Timer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span className="font-medium text-sm text-slate-900 dark:text-slate-100">
                              Auto Screenshot Timer
                            </span>
                          </div>
                          <Button
                            variant={
                              state.isTimerActive ? "default" : "outline"
                            }
                            size="sm"
                            onClick={() => {
                              const newTimerState = !state.isTimerActive;
                              dispatch({
                                type: "TOGGLE_TIMER",
                                payload: newTimerState,
                              });
                              if (newTimerState) {
                                dispatch({
                                  type: "SET_LAST_CAPTURE_TIME",
                                  payload: state.currentTime,
                                });
                              }
                            }}
                            className={
                              state.isTimerActive
                                ? "bg-green-600 hover:bg-green-700 text-white"
                                : ""
                            }
                          >
                            {state.isTimerActive ? "Stop Timer" : "Start Timer"}
                          </Button>
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                            <label className="text-sm font-medium whitespace-nowrap text-slate-700 dark:text-slate-300">
                              Interval:
                            </label>
                            <select
                              value={state.timerInterval}
                              onChange={(e) =>
                                dispatch({
                                  type: "SET_TIMER_INTERVAL",
                                  payload: Number(e.target.value),
                                })
                              }
                              className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
                              disabled={state.isTimerActive}
                            >
                              <option value={1}>1 second</option>
                              <option value={2}>2 seconds</option>
                              <option value={3}>3 seconds</option>
                              <option value={5}>5 seconds</option>
                              <option value={10}>10 seconds</option>
                              <option value={15}>15 seconds</option>
                              <option value={30}>30 seconds</option>
                              <option value={60}>1 minute</option>
                            </select>
                          </div>

                          {state.isTimerActive && (
                            <div className="flex items-center gap-2 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30 px-3 py-2 rounded-md">
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                              <span>
                                Auto capturing every {state.timerInterval}s
                              </span>
                            </div>
                          )}

                          {!state.isTimerActive &&
                            state.screenshots.length > 0 && (
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                Timer stopped. {state.screenshots.length}{" "}
                                screenshots captured.
                              </div>
                            )}
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-2">
                      <Slider
                        value={[state.currentTime]}
                        max={state.duration}
                        step={0.1}
                        onValueChange={handleSeek}
                        className="w-full"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Screenshots Panel */}
            <div className="space-y-4">
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200 dark:border-slate-700">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg text-slate-900 dark:text-slate-100">
                      <ImageIcon className="w-5 h-5" />
                      Screenshots
                      <Badge variant="secondary">
                        {state.screenshots.length}
                      </Badge>
                    </CardTitle>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setViewMode(viewMode === "list" ? "grid" : "list")
                        }
                        className="w-8 h-8 p-0"
                      >
                        {viewMode === "list" ? (
                          <Grid3X3 className="w-4 h-4" />
                        ) : (
                          <List className="w-4 h-4" />
                        )}
                      </Button>
                      {state.screenshots.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearAllScreenshots}
                          className="w-8 h-8 p-0 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <ScrollArea className="h-[400px] xl:h-[500px]">
                    {state.screenshots.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-3">
                          <Camera className="w-8 h-8" />
                        </div>
                        <p className="font-medium">No screenshots yet</p>
                        <p className="text-sm">
                          Capture moments from your video
                        </p>
                      </div>
                    ) : (
                      <div
                        className={
                          viewMode === "grid"
                            ? "grid grid-cols-2 gap-3"
                            : "space-y-3"
                        }
                      >
                        {state.screenshots.map((screenshot) => (
                          <div
                            key={screenshot.id}
                            className={`group relative bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-200 ${
                              viewMode === "grid" ? "aspect-square" : ""
                            }`}
                          >
                            {viewMode === "list" ? (
                              <div className="flex items-center gap-3">
                                <img
                                  src={
                                    screenshot.imageUrl || "/placeholder.svg"
                                  }
                                  alt={`Screenshot at ${screenshot.formattedTime}`}
                                  className="w-16 h-12 object-cover rounded cursor-pointer hover:scale-105 transition-transform"
                                  onClick={() => openPreview(screenshot)}
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                                    <span className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                      {screenshot.formattedTime}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs"
                                      onClick={() => openPreview(screenshot)}
                                    >
                                      <Eye className="w-3 h-3 mr-1" />
                                      Preview
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs"
                                      onClick={() =>
                                        downloadScreenshot(screenshot)
                                      }
                                    >
                                      <Download className="w-3 h-3 mr-1" />
                                      Save
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                      onClick={() =>
                                        dispatch({
                                          type: "REMOVE_SCREENSHOT",
                                          payload: screenshot.id,
                                        })
                                      }
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <img
                                  src={
                                    screenshot.imageUrl || "/placeholder.svg"
                                  }
                                  alt={`Screenshot at ${screenshot.formattedTime}`}
                                  className="w-full aspect-video object-cover rounded cursor-pointer hover:scale-105 transition-transform"
                                  onClick={() => openPreview(screenshot)}
                                />
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                      {screenshot.formattedTime}
                                    </span>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-6 h-6 p-0"
                                      onClick={() => openPreview(screenshot)}
                                    >
                                      <Eye className="w-3 h-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-6 h-6 p-0"
                                      onClick={() =>
                                        downloadScreenshot(screenshot)
                                      }
                                    >
                                      <Download className="w-3 h-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-6 h-6 p-0 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                      onClick={() =>
                                        dispatch({
                                          type: "REMOVE_SCREENSHOT",
                                          payload: screenshot.id,
                                        })
                                      }
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Screenshot Preview Modal */}
        <Dialog open={previewModalOpen} onOpenChange={setPreviewModalOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                Screenshot Preview
                {selectedScreenshot && (
                  <Badge variant="outline" className="ml-2">
                    {selectedScreenshot.formattedTime}
                  </Badge>
                )}
              </DialogTitle>
            </DialogHeader>
            {selectedScreenshot && (
              <div className="space-y-4">
                <div className="relative bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden">
                  <img
                    src={selectedScreenshot.imageUrl || "/placeholder.svg"}
                    alt={`Screenshot at ${selectedScreenshot.formattedTime}`}
                    className="w-full h-auto max-h-[60vh] object-contain"
                  />
                </div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Clock className="w-4 h-4" />
                    Captured at {selectedScreenshot.formattedTime}
                  </div>
                  <Button
                    onClick={() => downloadScreenshot(selectedScreenshot)}
                    className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
