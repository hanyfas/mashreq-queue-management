# Mashreq Bank Queue Management System - DIC Branch

A modern, responsive web application for displaying queue management information at Mashreq Bank's DIC Branch. This system provides real-time updates on customer queue status, current serving counter, and waiting customers.

## Features

- **Real-time Queue Display**: Shows currently serving customer and waiting queue
- **Counter Management**: Displays active counter information
- **Responsive Design**: Works on desktop and mobile devices
- **Modern UI**: Clean, professional interface with Mashreq branding
- **Priority Queue Support**: Special handling for SME and T-type customers
- **Auto-refresh**: Updates every 15 seconds with demo data
- **API Integration Ready**: Prepared for real API integration

## Project Structure

```
├── index.html              # Main application file
├── returned_json_19072022.txt  # Sample API response data
├── .gitignore             # Git ignore rules
└── README.md              # This file
```

## Technologies Used

- **HTML5**: Semantic markup structure
- **CSS3**: Modern styling with animations and responsive design
- **JavaScript**: Queue management logic and API integration
- **Google Fonts**: Inter font family for typography

## Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Web server (optional, for local development)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd Mashreq_Q_Code
   ```

2. Open `index.html` in your web browser or serve it using a local web server:
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js (if you have http-server installed)
   npx http-server
   ```

3. Navigate to `http://localhost:8000` in your browser

## Configuration

### API Integration

The application is configured to connect to the Mashreq Bank API endpoint:
```
http://digital.mashreqbank.com/api/ubtablet-facade/api/v1/mqm/customers-display/subscribe/DIC
```

To enable real API integration:
1. Uncomment the `startPolling()` call in the `init()` method
2. Comment out the `loadDemoData()` call
3. Add proper authentication headers if required

### Counter Configuration

The system is currently set to Counter 1. To change the counter:
```javascript
queueManager.setCounter(2); // Change to counter 2
```

## Data Format

The application expects JSON data in the following format:

```json
{
  "Status": "Success",
  "data": [
    {
      "calledOut": true,
      "token": "PB-S-099",
      "walkInTime": "2022-07-19 14:19:42",
      "staffName": "Sohae",
      "counter": 1,
      "callOutTime": "2022-07-19 15:14:05"
    },
    {
      "calledOut": false,
      "token": "PB-S-100",
      "walkInTime": "2022-07-19 14:20:21",
      "counter": 0
    }
  ]
}
```

## Features Breakdown

### Queue Types
- **PB-S**: Personal Banking - Standard
- **PB-T**: Personal Banking - Tellers
- **SME-S**: Small Medium Enterprise - Standard

### Priority Handling
- SME and T-type customers are highlighted with special styling
- Priority customers show with a star icon and golden glow effect

### Visual Elements
- Gradient background with Mashreq orange theme
- Animated ticket scrolling for waiting queue
- Real-time timestamp updates
- Responsive design for different screen sizes

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Development

### Local Development
The application uses demo data by default. To test with real data:
1. Ensure API endpoint is accessible
2. Uncomment API polling code
3. Add authentication if required

### Customization
- Modify CSS variables for color scheme changes
- Update API endpoint URL for different branches
- Adjust polling interval as needed

## License

This project is proprietary to Mashreq Bank and is intended for internal use only.

## Support

For technical support or questions about this application, please contact the development team.

## Version History

- **v1.0.0**: Initial release with demo data and basic queue management
- **v1.1.0**: Added API integration support and enhanced UI
