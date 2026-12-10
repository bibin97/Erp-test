const Notification = require('../models/Notification');

const createNotification = async ({
  recipient,
  title,
  message,
  type = 'system',
  relatedTask = null,
}) => {
  try {
    await Notification.create({
      recipient,
      title,
      message,
      type,
      relatedTask,
    });
  } catch (err) {
    console.error('Notification creation error:', err.message);
  }
};

module.exports = { createNotification };
