import os
import logging
from flask import Flask, render_template, request, flash, redirect, url_for, jsonify, make_response
from youtube_service import YouTubeService

# Configure logging
logging.basicConfig(level=logging.DEBUG)

# Create Flask app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "your-secret-key-here")

# Initialize YouTube service
youtube_service = YouTubeService()

@app.route('/')
def index():
    """Main page with playlist input form"""
    return render_template('index.html')

@app.route('/playlist/<playlist_id>')
def view_playlist(playlist_id):
    """View playlist data"""
    try:
        # Get playlist data from YouTube API
        playlist_data = youtube_service.get_playlist_data(playlist_id)
        
        if playlist_data['success']:
            return render_template('playlist.html', 
                                 playlist_data=playlist_data['data'],
                                 playlist_id=playlist_id)
        else:
            flash(f"Error loading playlist: {playlist_data['error']}", 'error')
            return redirect(url_for('index'))
            
    except Exception as e:
        logging.error(f"Error in view_playlist: {str(e)}")
        flash("An unexpected error occurred while loading the playlist.", 'error')
        return redirect(url_for('index'))

@app.route('/search_playlist', methods=['POST'])
def search_playlist():
    """Handle playlist search form submission"""
    from flask import session
    
    playlist_id = request.form.get('playlist_id', '').strip()
    api_key = request.form.get('api_key', '').strip()
    
    if not playlist_id:
        flash("Please enter a valid playlist ID or URL.", 'warning')
        return redirect(url_for('index'))
    
    # Store API key in session if provided
    if api_key:
        session['api_key'] = api_key
        # Update YouTube service with new API key
        youtube_service.api_key = api_key
    elif 'api_key' in session:
        # Use stored API key
        youtube_service.api_key = session['api_key']
    
    # Extract playlist ID from URL if needed
    playlist_id = youtube_service.extract_playlist_id(playlist_id)
    
    if not playlist_id:
        flash("Invalid playlist ID or URL format.", 'error')
        return redirect(url_for('index'))
    
    return redirect(url_for('view_playlist', playlist_id=playlist_id))

@app.route('/static_playlist/<playlist_id>')
def generate_static_playlist(playlist_id):
    """Generate static HTML page for playlist that can be saved offline"""
    try:
        # Get playlist data from YouTube API
        playlist_data = youtube_service.get_playlist_data(playlist_id)
        
        if playlist_data['success']:
            # Generate static HTML with embedded CSS and JS
            html_content = render_template('static_playlist.html', 
                                         playlist_data=playlist_data['data'],
                                         playlist_id=playlist_id)
            
            # Create response with proper headers for downloading
            response = make_response(html_content)
            response.headers['Content-Type'] = 'text/html; charset=utf-8'
            
            # Suggest filename for download (ASCII only for compatibility)
            import re
            safe_title = re.sub(r'[^\w\s-]', '', playlist_data['data']['title'])
            safe_title = re.sub(r'[-\s]+', '_', safe_title)
            safe_title = safe_title.encode('ascii', 'ignore').decode('ascii')
            filename = f"{safe_title[:30]}_playlist.html" if safe_title else "playlist.html"
            response.headers['Content-Disposition'] = f'attachment; filename={filename}'
            
            return response
        else:
            flash(f"Error loading playlist: {playlist_data['error']}", 'error')
            return redirect(url_for('index'))
            
    except Exception as e:
        logging.error(f"Error in generate_static_playlist: {str(e)}")
        flash("An unexpected error occurred while generating static page.", 'error')
        return redirect(url_for('index'))

@app.route('/api/filter_videos')
def filter_videos():
    """API endpoint for filtering videos (for AJAX calls)"""
    playlist_id = request.args.get('playlist_id')
    search_term = request.args.get('search', '').lower()
    
    if not playlist_id:
        return jsonify({'error': 'No playlist ID provided'}), 400
    
    try:
        playlist_data = youtube_service.get_playlist_data(playlist_id)
        
        if not playlist_data['success']:
            return jsonify({'error': playlist_data['error']}), 400
        
        videos = playlist_data['data']['videos']
        
        # Filter videos based on search term
        if search_term:
            filtered_videos = []
            for video in videos:
                if (search_term in video['title'].lower() or 
                    search_term in video['description'].lower()):
                    filtered_videos.append(video)
            videos = filtered_videos
        
        return jsonify({
            'success': True,
            'videos': videos,
            'total_count': len(videos)
        })
        
    except Exception as e:
        logging.error(f"Error in filter_videos: {str(e)}")
        return jsonify({'error': 'An error occurred while filtering videos'}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
