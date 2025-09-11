import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import Footer from '../../components/Footer';
import {
  FaArrowLeft,
  FaPaperclip,
  FaTimes,
  FaRegSmile,
  FaThumbsUp,
  FaReply,
  FaEllipsisV,
  FaCheck
} from 'react-icons/fa';
import { IoMdSend } from 'react-icons/io';
import { EmojiPicker } from '../../components/EmojiPicker';
import avatarPlaceholder from '../../assets/images/avatar-placeholder.jpg';
import { db, auth, storage } from '../../firebase/firebaseConfig'; // Import Firebase services
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore'; // Import Firestore functions
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'; // Import Storage functions

// Helper function to build a nested comment tree
const buildCommentTree = (flatComments) => {
  const commentMap = {};
  const rootComments = [];

  flatComments.forEach(comment => {
    commentMap[comment.id] = { ...comment, replies: [] };
  });

  flatComments.forEach(comment => {
    if (comment.parentId) {
      const parent = commentMap[comment.parentId];
      if (parent) {
        parent.replies.push(commentMap[comment.id]);
      } else {
        // Handle orphaned replies if necessary (e.g., parent deleted)
        console.warn(`Orphaned reply found: ${comment.id} with parentId ${comment.parentId}`);
        // Optionally add to root or filter out
      }
    } else {
      rootComments.push(commentMap[comment.id]);
    }
  });

  // Sort root comments and their replies by createdAt
  rootComments.sort((a, b) => a.createdAt?.toDate() - b.createdAt?.toDate());
  rootComments.forEach(comment => {
    comment.replies.sort((a, b) => a.createdAt?.toDate() - b.createdAt?.toDate());
  });


  return rootComments;
};

function SuggestionComments() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [attachment, setAttachment] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestion, setSuggestion] = useState(null); // State to hold suggestion data

  // Fetch suggestion data (replace with actual fetch from Firestore if needed)
  // For now, using a placeholder structure
  useEffect(() => {
    // In a real app, you would fetch the suggestion details from Firestore
    // based on the 'id' param here.
    // For this example, we'll use a basic structure.
    setSuggestion({
      id: id,
      title: 'Loading Suggestion...', // Placeholder title
      votes: 0,
      status: 'Loading',
      category: 'Loading'
    });

    // Simulate fetching suggestion details
    const fetchSuggestionDetails = async () => {
      try {
        // Replace with actual Firestore fetch:
        const docRef = doc(db, "suggestions", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSuggestion({ id: docSnap.id, ...docSnap.data() });
        } else {
          console.log("No such suggestion!");
          // Handle case where suggestion is not found, maybe navigate to 404
        }
      } catch (error) {
        console.error("Error fetching suggestion details:", error);
        // Handle error
      }
    };

    fetchSuggestionDetails();

  }, [id]);


  // Load comments from Firestore
  useEffect(() => {
    if (!id) return; // Don't fetch if id is not available

    const commentsCollectionRef = collection(db, 'comments');
    const commentsQuery = query(
      commentsCollectionRef,
      where('suggestionId', '==', id),
      orderBy('createdAt', 'asc') // Order by timestamp
    );

    const unsubscribe = onSnapshot(commentsQuery, (snapshot) => {
      const flatComments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      const nestedComments = buildCommentTree(flatComments);
      setComments(nestedComments);
    }, (error) => {
      console.error('Error fetching comments:', error);
      // Handle error
    });

    // Clean up the listener on component unmount
    return () => unsubscribe();
  }, [id]); // Re-run effect if suggestion ID changes

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAttachment(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachmentPreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setAttachmentPreview(null);
      }
    }
  };

  const removeAttachment = () => {
    setAttachment(null);
    setAttachmentPreview(null);
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim() && !attachment) return;

    setIsSubmitting(true);

    const currentUser = auth.currentUser;
    if (!currentUser) {
      console.error("No user logged in to post comment.");
      setIsSubmitting(false);
      // Optionally, show a message to the user
      return;
    }

    let attachmentData = null;
    if (attachment) {
      try {
        const storageRef = ref(storage, `attachments/${currentUser.uid}/${Date.now()}_${attachment.name}`);
        const uploadResult = await uploadBytes(storageRef, attachment);
        const downloadURL = await getDownloadURL(uploadResult.ref);
        attachmentData = {
          name: attachment.name,
          type: attachment.type,
          url: downloadURL,
        };
      } catch (error) {
        console.error("Error uploading attachment:", error);
        setIsSubmitting(false);
        // Optionally, show an error message to the user
        return;
      }
    }

    try {
      const newComment = {
        suggestionId: id, // Associate comment with the suggestion
        authorId: currentUser.uid,
        authorName: currentUser.displayName || 'Anonymous', // Use display name or default
        authorAvatar: currentUser.photoURL || avatarPlaceholder, // Use photo URL or default
        text: comment,
        createdAt: serverTimestamp(), // Use server timestamp
        likes: 0,
        replies: [], // Initialize with empty replies array
        ...(replyingTo && { parentId: replyingTo.id }), // Add parentId if it's a reply
        ...(attachmentData && { attachment: attachmentData }), // Add attachment data if present
      };

      // Add the new comment to the 'comments' collection
      await addDoc(collection(db, 'comments'), newComment);

      // The onSnapshot listener will automatically update the 'comments' state
      // No need to manually update state here for new top-level comments

      // Reset form
      setComment('');
      setAttachment(null);
      setAttachmentPreview(null);
      setReplyingTo(null);
    } catch (error) {
      console.error('Error submitting comment:', error);
      // Optionally, show an error message to the user
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (window.confirm("Are you sure you want to delete this comment?")) {
      try {
        await deleteDoc(doc(db, "comments", commentId));
        console.log("Comment successfully deleted!");
        // onSnapshot listener will automatically update the UI
      } catch (error) {
        console.error("Error removing comment: ", error);
        // Optionally, show an error message to the user
      }
    }
  };

  const handleLikeComment = async (commentId) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      console.error("No user logged in to like comment.");
      // Optionally, show a message to the user
      return;
    }

    const commentRef = doc(db, 'comments', commentId);

    try {
      // Fetch the current state of the comment
      const docSnap = await getDoc(commentRef);

      if (docSnap.exists()) {
        const commentData = docSnap.data();
        const likedByUsers = commentData.likedByUsers || [];
        const userId = currentUser.uid;

        let newLikes = commentData.likes || 0;
        let newLikedByUsers = [...likedByUsers];

        if (likedByUsers.includes(userId)) {
          // User has already liked, so unlike
          newLikedByUsers = newLikedByUsers.filter(id => id !== userId);
          newLikes = Math.max(0, newLikes - 1); // Ensure likes don't go below zero
          console.log(`User ${userId} unliked comment ${commentId}`);
        } else {
          // User has not liked, so like
          newLikedByUsers.push(userId);
          newLikes = newLikes + 1;
          console.log(`User ${userId} liked comment ${commentId}`);
        }

        // Update the comment document in Firestore
        await updateDoc(commentRef, {
          likes: newLikes,
          likedByUsers: newLikedByUsers
        });

        // onSnapshot listener will automatically update the UI
      } else {
        console.error(`Comment with ID ${commentId} not found.`);
        // Handle case where comment is not found
      }

    } catch (error) {
      console.error("Error liking/unliking comment: ", error);
      // Optionally, show an error message to the user
    }
  };

  // eslint-disable-next-line no-unused-vars
  const formatDate = (dateString) => {
    // In a real app, you would use a proper date formatting library
    // For Firestore timestamps, you can use comment.createdAt?.toDate().toLocaleString()
    return dateString;
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Nav
        isMobile={isMobile}
        sidebarOpen={sidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarOpen={setSidebarOpen}
      />

      <div className="flex flex-1 pt-16">
        <Sidebar
          isMobile={isMobile}
          sidebarOpen={sidebarOpen}
          sidebarCollapsed={sidebarCollapsed}
          setSidebarOpen={setSidebarOpen}
          setSidebarCollapsed={setSidebarCollapsed}
        />

        <main className={`flex-1 transition-all duration-300 ${
            isMobile ? 'ml-0' : sidebarCollapsed ? 'ml-20' : 'ml-64'
          } p-4 md:p-6`}>
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center text-gray-600 hover:text-gray-900"
              >
                <FaArrowLeft className="mr-2" />
                Back to Suggestion
              </button>
              {/* Conditionally render suggestion details */}
              {suggestion ? (
              <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
                <div className="border-b border-gray-200 pb-4 mb-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h1 className="text-2xl font-bold text-slate-700 mb-1">
                        <span className='text-green-700'>Comments on:</span> {suggestion.title}
                      </h1>
                      <div className="flex items-center space-x-3 text-sm text-gray-600 mb-3">
                        <span className="bg-gray-100 px-2 py-1 rounded-md text-gray-700 font-medium">#{suggestion.id}</span>
                        <span className="capitalize bg-blue-50 text-blue-700 px-2 py-1 rounded-md">{suggestion.category}</span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          suggestion.status === 'Approved' ? 'bg-green-100 text-green-800' :
                          suggestion.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {suggestion.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-slate-100 p-4 rounded-md border-l-2 border-green-500">
                    <h3 className="text-sm font-medium text-gray-500 mb-2">Suggestion Description</h3>
                    <p className="text-gray-700 whitespace-pre-line">{suggestion.description}</p> {/* Display message field */}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 bg-white rounded-lg shadow-sm p-6 animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-6"></div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            )}
            </div>

            {/* Comment Form */}
            <div className="bg-white rounded-lg shadow-sm mb-6 overflow-hidden">
              <form onSubmit={handleSubmitComment}>
                <div className="p-4 border-b border-gray-200">
                  <h2 className="font-medium text-gray-800">
                    {replyingTo ? `Replying to ${replyingTo.authorName || 'a comment'}` : 'Add your comment'}
                  </h2>
                </div>
                
                <div className="p-4">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Write your comment here..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 min-h-[100px]"
                    rows={3}
                  />
                  
                  {attachmentPreview && (
                    <div className="mt-3 relative">
                      <img 
                        src={attachmentPreview} 
                        alt="Preview" 
                        className="max-w-full h-auto max-h-48 rounded-md border border-gray-300"
                      />
                      <button
                        type="button"
                        onClick={removeAttachment}
                        className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-md text-gray-600 hover:text-red-500"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  )}
                  
                  {attachment && !attachmentPreview && (
                    <div className="mt-3 flex items-center justify-between bg-gray-50 p-2 rounded-md border border-gray-200">
                      <div className="flex items-center">
                        <FaPaperclip className="text-gray-500 mr-2" />
                        <span className="text-sm text-gray-700 truncate max-w-xs">
                          {attachment.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={removeAttachment}
                        className="text-gray-500 hover:text-red-500"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  )}
                </div>
                
                <div className="bg-gray-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <label className="cursor-pointer text-gray-500 hover:text-green-500 p-1 rounded-full hover:bg-gray-100">
                      <input 
                        type="file" 
                        className="hidden" 
                        onChange={handleFileChange}
                        accept="image/*,.pdf,.doc,.docx"
                      />
                      <FaPaperclip />
                    </label>
                    
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="text-gray-500 hover:text-yellow-500 p-1 rounded-full hover:bg-gray-100"
                    >
                      <FaRegSmile />
                    </button>
                    
                    {showEmojiPicker && (
                      <div className="absolute bottom-16 left-4 z-10">
                        <EmojiPicker 
                          onSelect={(emoji) => {
                            setComment(prev => prev + emoji);
                            setShowEmojiPicker(false);
                          }} 
                          onClose={() => setShowEmojiPicker(false)}
                        />
                      </div>
                    )}
                    
                    {replyingTo && (
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="text-sm text-gray-500 hover:text-gray-700 flex items-center ml-2"
                      >
                        <FaTimes className="mr-1" />
                        Cancel reply
                      </button>
                    )}
                  </div>
                  
                  <button
                    type="submit"
                    disabled={isSubmitting || (!comment.trim() && !attachment)}
                    className={`inline-flex items-center px-4 py-2 rounded-md shadow-sm text-sm font-medium text-white ${
                      isSubmitting || (!comment.trim() && !attachment)
                        ? 'bg-green-400 cursor-not-allowed'
                        : 'bg-green-600 hover:bg-green-700'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Posting...
                      </>
                    ) : (
                      <>
                        <IoMdSend className="-ml-1 mr-2" />
                        Post Comment
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Comments List */}
            <div className="space-y-6">
              {comments.length === 0 ? (
                <div className="bg-white rounded-lg shadow-sm p-6 text-center text-gray-500">
                  No comments yet. Be the first to comment!
                </div>
              ) : (
                comments.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    onReply={setReplyingTo} // Pass setReplyingTo as onReply
                    onLike={handleLikeComment}
                    onDelete={handleDeleteComment} // Pass handleDeleteComment
                  />
                ))
              )}
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
};

// New CommentItem component for recursive rendering
const CommentItem = ({ comment, onReply, onLike, onDelete }) => { // Accept onDelete prop
  const avatarPlaceholder = '../../assets/images/avatar-placeholder.jpg'; // Define placeholder here or import
  const currentUser = auth.currentUser; // Get current user

  // Check if the current user is the author of the comment
  const isAuthor = currentUser && currentUser.uid === comment.authorId;

  return (
    <div className={`rounded-lg shadow-sm overflow-hidden ${comment.parentId ? 'bg-gray-100 border-l-4 border-green-500 ml-4' : 'bg-white'}`}> {/* Conditional styling for replies */}
      {/* Main Comment Content */}
      <div className="p-4">
        <div className="flex items-start space-x-3">
          <img
            src={comment.authorAvatar || avatarPlaceholder}
            alt={comment.authorName || 'Anonymous'}
            className={`rounded-full object-cover ${comment.parentId ? 'h-8 w-8' : 'h-10 w-10'}`} // Conditional avatar size
          />
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{comment.authorName || 'Anonymous'}</h3>
                <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                  {/* Role might not be available */}
                  {/* <span>{comment.role}</span> */} 
                  {/* <span>•</span> */}
                  <span>{comment.createdAt?.toDate().toLocaleString() || 'just now'}</span>
                </div>
              </div>
              
              {/* Options button (e.g., for deleting) */}
              {/* Conditionally render delete button if current user is the author */}
              {isAuthor && (
                <button
                  onClick={() => onDelete(comment.id)}
                  className="text-gray-400 hover:text-red-600"
                  title="Delete Comment"
                >
                  <FaTimes /> {/* Using FaTimes for a simple delete icon */}
                </button>
              )}
            </div>
            
            <p className={`mt-2 whitespace-pre-line ${comment.parentId ? 'text-sm text-gray-600' : 'text-gray-700'}`}>{comment.text}</p> {/* Conditional text styling */}
            
            {comment.attachment && (
              <div className="mt-3 p-2 border border-gray-200 rounded-md inline-block">
                <div className="flex items-center">
                  <FaPaperclip className="text-gray-500 mr-2" />
                  <a
                    href={comment.attachment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline cursor-pointer"
                  >
                    {comment.attachment.name}
                  </a>
                </div>
              </div>
            )}
            
            <div className="mt-3 flex items-center space-x-4">
              <button
                onClick={() => onLike(comment.id)}
                className={`flex items-center text-sm ${comment.liked ? 'text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <FaThumbsUp className="mr-1" />
                {comment.likes > 0 && <span>{comment.likes}</span>}
                <span className="ml-1">Like</span>
              </button>
              
              <button
                onClick={() => onReply(comment)} // Use onReply prop
                className="flex items-center text-sm text-gray-500 hover:text-gray-700"
              >
                <FaReply className="mr-1" />
                Reply
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Render Replies Recursively */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="bg-gray-50 border-t border-gray-200 p-4 pl-0"> {/* Adjusted padding here */}
          <div className="space-y-4">
            {comment.replies.map(reply => (
              <CommentItem
                key={reply.id}
                comment={reply}
                onReply={onReply} // Pass onReply down to replies
                onLike={onLike}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SuggestionComments;