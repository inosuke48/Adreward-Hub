# AdReward Hub - Modern Ad Reward Website

A fully functional, modern-looking AdReward website with an admin panel built using HTML, CSS, and JavaScript.

## Features

### Main Website
- **Modern Design**: Beautiful, responsive design with gradient backgrounds and smooth animations
- **Ad Display**: Dynamic ad cards with categories, rewards, and descriptions
- **Ad Watching**: Interactive ad viewing with countdown timer and reward claiming
- **User Earnings**: Track and display user earnings with progress indicators
- **Responsive Layout**: Works perfectly on desktop, tablet, and mobile devices
- **Smooth Animations**: CSS animations and transitions for better user experience

### Admin Panel
- **Secure Login**: Password-protected admin access
- **Ad Management**: Create, edit, delete, and manage advertisements
- **Analytics Dashboard**: View statistics and performance metrics
- **Settings Panel**: Configure site settings and security options
- **Search & Filter**: Find ads quickly with search and category filters
- **Real-time Updates**: All changes are saved to localStorage

## Getting Started

### 1. Open the Website
Simply open `index.html` in your web browser to access the main AdReward website.

### 2. Access Admin Panel
- Navigate to `admin.html` or click the "Admin" link in the navigation
- **Default Login Credentials:**
  - Username: `admin`
  - Password: `admin123`

### 3. Managing Ads
1. **Add New Ad**: Click "Add New Ad" button in the admin panel
2. **Fill Required Fields**:
   - Ad Title
   - Category (Technology, Finance, Health, Entertainment, Shopping, Other)
   - Description
   - Ad URL
   - Reward Amount ($0.01 - $10.00)
   - Duration (5-300 seconds)
   - Ad Code (HTML/JavaScript - optional)
   - Status (Active/Inactive)

3. **Edit/Delete**: Use the action buttons in the ads table

## File Structure

```
AdReward Hub/
├── index.html          # Main website
├── admin.html          # Admin panel
├── styles.css          # All CSS styles
├── script.js           # Main website JavaScript
├── admin.js            # Admin panel JavaScript
└── README.md           # This file
```

## Key Features Explained

### Ad Code Support
The admin can paste HTML, JavaScript, or iframe code for ads. This allows for:
- Custom HTML advertisements
- JavaScript-based interactive ads
- Embedded iframe content
- Rich media advertisements

### Local Storage
All data is stored in the browser's localStorage:
- User earnings persist between sessions
- Admin settings are saved
- Ad data is maintained
- Authentication state is remembered

### Responsive Design
The website adapts to different screen sizes:
- Desktop: Full grid layout with sidebars
- Tablet: Adjusted grid columns
- Mobile: Single column layout with collapsible navigation

## Customization

### Changing Default Settings
1. Access the admin panel
2. Go to the "Settings" tab
3. Modify:
   - Site title
   - Default reward amount
   - Default ad duration
   - Admin credentials

### Styling Modifications
Edit `styles.css` to customize:
- Colors and gradients
- Fonts and typography
- Layout and spacing
- Animations and transitions

### Adding New Features
The modular JavaScript structure makes it easy to add:
- New ad categories
- Additional reward types
- Enhanced analytics
- User accounts system

## Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge
- Mobile browsers

## Security Notes

- Admin credentials are stored in localStorage (for demo purposes)
- In production, implement proper server-side authentication
- Validate all user inputs
- Sanitize ad code before display

## Future Enhancements

Potential improvements for production use:
- Backend API integration
- User registration system
- Payment processing
- Advanced analytics
- Email notifications
- Multi-language support
- SEO optimization

## Support

For questions or issues:
1. Check the browser console for errors
2. Ensure all files are in the same directory
3. Verify localStorage is enabled in your browser
4. Try clearing browser cache if issues persist

## License

This project is open source and available under the MIT License.

---

**Enjoy your new AdReward website!** 🎉