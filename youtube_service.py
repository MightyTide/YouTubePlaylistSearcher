import os
import requests
import logging
import re
from urllib.parse import urlparse, parse_qs

class YouTubeService:
    def __init__(self):
        self.api_key = os.getenv("YOUTUBE_API_KEY", "AIzaSyDRghAshtH1IwKol7FdBCidctI1Njrx0sk")
        self.base_url = "https://www.googleapis.com/youtube/v3"
        
    def extract_playlist_id(self, input_string):
        """Extract playlist ID from URL or return the ID if it's already clean"""
        # If it's already a clean playlist ID (starts with PL and is alphanumeric)
        if re.match(r'^PL[a-zA-Z0-9_-]+$', input_string):
            return input_string
            
        # Try to extract from URL
        try:
            parsed_url = urlparse(input_string)
            
            # Handle different YouTube URL formats
            if 'youtube.com' in parsed_url.netloc or 'youtu.be' in parsed_url.netloc:
                query_params = parse_qs(parsed_url.query)
                
                # Standard playlist URL: https://www.youtube.com/playlist?list=...
                if 'list' in query_params:
                    return query_params['list'][0]
                    
                # Video URL with playlist: https://www.youtube.com/watch?v=...&list=...
                if parsed_url.path == '/watch' and 'list' in query_params:
                    return query_params['list'][0]
                    
        except Exception as e:
            logging.error(f"Error parsing URL: {str(e)}")
            
        return None
    
    def get_playlist_data(self, playlist_id):
        """Get complete playlist data including videos"""
        try:
            # Step 1: Get playlist items (video IDs)
            playlist_items = self._get_playlist_items(playlist_id)
            if not playlist_items['success']:
                return playlist_items
                
            video_ids = playlist_items['video_ids']
            
            if not video_ids:
                return {
                    'success': False,
                    'error': 'No videos found in this playlist or playlist is empty.'
                }
            
            # Step 2: Get video details
            videos_data = self._get_videos_details(video_ids)
            if not videos_data['success']:
                return videos_data
            
            # Step 3: Get playlist metadata
            playlist_metadata = self._get_playlist_metadata(playlist_id)
            
            return {
                'success': True,
                'data': {
                    'playlist_id': playlist_id,
                    'title': playlist_metadata.get('title', 'Unknown Playlist'),
                    'description': playlist_metadata.get('description', ''),
                    'channel_title': playlist_metadata.get('channel_title', 'Unknown Channel'),
                    'video_count': len(videos_data['videos']),
                    'videos': videos_data['videos']
                }
            }
            
        except Exception as e:
            logging.error(f"Error in get_playlist_data: {str(e)}")
            return {
                'success': False,
                'error': f'An error occurred while fetching playlist data: {str(e)}'
            }
    
    def _get_playlist_items(self, playlist_id):
        """Get all video IDs from playlist"""
        try:
            video_ids = []
            next_page_token = None
            
            while True:
                url = f"{self.base_url}/playlistItems"
                params = {
                    'part': 'snippet',
                    'playlistId': playlist_id,
                    'key': self.api_key,
                    'maxResults': 50
                }
                
                if next_page_token:
                    params['pageToken'] = next_page_token
                
                response = requests.get(url, params=params)
                data = response.json()
                
                if 'error' in data:
                    error_msg = data['error'].get('message', 'Unknown API error')
                    if data['error'].get('code') == 404:
                        error_msg = 'Playlist not found. Please check the playlist ID and make sure it\'s public.'
                    elif data['error'].get('code') == 403:
                        error_msg = 'Access denied. The playlist may be private or the API quota has been exceeded.'
                    
                    return {
                        'success': False,
                        'error': error_msg
                    }
                
                # Extract video IDs
                for item in data.get('items', []):
                    video_id = item['snippet']['resourceId']['videoId']
                    video_ids.append(video_id)
                
                # Check if there are more pages
                next_page_token = data.get('nextPageToken')
                if not next_page_token:
                    break
            
            return {
                'success': True,
                'video_ids': video_ids
            }
            
        except requests.RequestException as e:
            logging.error(f"Request error in _get_playlist_items: {str(e)}")
            return {
                'success': False,
                'error': 'Network error occurred while fetching playlist items.'
            }
    
    def _get_videos_details(self, video_ids):
        """Get detailed information for all videos"""
        try:
            all_videos = []
            
            # Process videos in batches of 50 (API limit)
            for i in range(0, len(video_ids), 50):
                batch_ids = video_ids[i:i+50]
                video_ids_string = ",".join(batch_ids)
                
                url = f"{self.base_url}/videos"
                params = {
                    'part': 'snippet,contentDetails',
                    'id': video_ids_string,
                    'key': self.api_key
                }
                
                response = requests.get(url, params=params)
                data = response.json()
                
                if 'error' in data:
                    return {
                        'success': False,
                        'error': data['error'].get('message', 'Error fetching video details')
                    }
                
                # Process videos
                for video in data.get('items', []):
                    snippet = video['snippet']
                    content_details = video.get('contentDetails', {})
                    
                    video_info = {
                        'id': video['id'],
                        'title': snippet['title'],
                        'description': snippet['description'],
                        'channel_title': snippet['channelTitle'],
                        'published_at': snippet['publishedAt'],
                        'thumbnail': snippet['thumbnails'].get('medium', {}).get('url', ''),
                        'duration': content_details.get('duration', ''),
                        'url': f"https://www.youtube.com/watch?v={video['id']}"
                    }
                    
                    # Extract timestamps from description
                    video_info['timestamps'] = self._extract_timestamps(snippet['description'], video['id'])
                    
                    all_videos.append(video_info)
            
            return {
                'success': True,
                'videos': all_videos
            }
            
        except requests.RequestException as e:
            logging.error(f"Request error in _get_videos_details: {str(e)}")
            return {
                'success': False,
                'error': 'Network error occurred while fetching video details.'
            }
    
    def _get_playlist_metadata(self, playlist_id):
        """Get playlist metadata"""
        try:
            url = f"{self.base_url}/playlists"
            params = {
                'part': 'snippet',
                'id': playlist_id,
                'key': self.api_key
            }
            
            response = requests.get(url, params=params)
            data = response.json()
            
            if 'items' in data and data['items']:
                snippet = data['items'][0]['snippet']
                return {
                    'title': snippet['title'],
                    'description': snippet['description'],
                    'channel_title': snippet['channelTitle']
                }
            
            return {}
            
        except Exception as e:
            logging.error(f"Error getting playlist metadata: {str(e)}")
            return {}
    
    def _extract_timestamps(self, description, video_id):
        """Extract timestamps from video description and create clickable links"""
        if not description:
            return []
        
        # Regex patterns for common timestamp formats
        patterns = [
            r'(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—]\s*(.+?)(?=\n|\d{1,2}:\d{2}|$)',  # 1:23 - Description
            r'(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+?)(?=\n|\d{1,2}:\d{2}|$)',          # 1:23 Description
            r'(?:^|\n)\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*[-.–—:]?\s*(.+?)(?=\n|\d{1,2}:\d{2}|$)'  # More flexible format
        ]
        
        timestamps = []
        for pattern in patterns:
            matches = re.findall(pattern, description, re.MULTILINE | re.DOTALL)
            for match in matches:
                timestamp, desc = match
                if desc.strip() and len(desc.strip()) > 3:  # Filter out very short descriptions
                    # Convert timestamp to seconds for URL
                    seconds = self._timestamp_to_seconds(timestamp)
                    youtube_url = f"https://www.youtube.com/watch?v={video_id}&t={seconds}s"
                    
                    timestamps.append({
                        'timestamp': timestamp,
                        'description': desc.strip(),
                        'url': youtube_url,
                        'seconds': seconds
                    })
        
        # Remove duplicates while preserving order
        seen = set()
        unique_timestamps = []
        for ts in timestamps:
            key = (ts['timestamp'], ts['description'])
            if key not in seen:
                seen.add(key)
                unique_timestamps.append(ts)
        
        return unique_timestamps
    
    def _timestamp_to_seconds(self, timestamp):
        """Convert timestamp (1:23 or 1:23:45) to total seconds"""
        parts = timestamp.split(':')
        if len(parts) == 2:  # MM:SS
            return int(parts[0]) * 60 + int(parts[1])
        elif len(parts) == 3:  # HH:MM:SS
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
        return 0
