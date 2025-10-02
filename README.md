# YouTube Playlist Viewer

## Overview

A Flask-based web application that allows users to view and explore YouTube playlist contents with detailed video information. The application integrates with the YouTube Data API v3 to fetch playlist metadata, video details, and provides a user-friendly interface for browsing playlist contents. Users can input either a playlist URL or ID to view comprehensive information about all videos in the playlist.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Template Engine**: Jinja2 templating with Flask for server-side rendering
- **UI Framework**: Bootstrap 5 with dark theme for responsive design
- **Static Assets**: Organized structure with separate CSS and JavaScript files
- **Responsive Design**: Mobile-first approach with Bootstrap grid system

### Backend Architecture
- **Web Framework**: Flask with Python for lightweight web application development
- **Service Layer**: Modular YouTube service class (`YouTubeService`) for API interactions
- **URL Routing**: RESTful routes for playlist viewing and search functionality
- **Error Handling**: Comprehensive exception handling with user-friendly flash messages

### API Integration
- **YouTube Data API v3**: Integration for fetching playlist and video metadata
- **URL Processing**: Smart playlist ID extraction from various YouTube URL formats
- **Rate Limiting Awareness**: Designed to work within YouTube API quotas

### Data Flow
- **Input Processing**: Accepts both playlist URLs and raw playlist IDs
- **Data Fetching**: Two-step process: playlist items retrieval followed by video details
- **Template Rendering**: Server-side rendering with structured data passed to templates

## External Dependencies

### Third-party Services
- **YouTube Data API v3**: Core service for playlist and video data retrieval
- **Google APIs**: Authentication and quota management for YouTube API access

### Frontend Libraries
- **Bootstrap 5**: UI framework with dark theme variant from Replit CDN
- **Font Awesome 6.4.0**: Icon library for enhanced user interface
- **Bootstrap JavaScript**: Interactive components and responsive behavior

### Python Packages
- **Flask**: Web framework for application structure and routing
- **requests**: HTTP library for YouTube API communication
- **urllib.parse**: URL parsing and query parameter extraction

### Development Tools
- **Python logging**: Built-in logging for debugging and error tracking
- **Environment variables**: Configuration management for API keys and secrets