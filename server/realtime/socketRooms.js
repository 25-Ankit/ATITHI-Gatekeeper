/**
 * Assigns authorized rooms to a connected socket based exclusively on
 * server-verified database records.
 * Clients cannot arbitrarily join unauthorized rooms.
 */
export function assignSocketRooms(socket) {
  const user = socket.user;
  if (!user) return;

  // 1. Personal user room (for direct notifications)
  socket.join(`user:${user._id}`);

  // 2. Role-based rooms
  if (user.role === 'ADMIN') {
    socket.join('role:admin');
  } else if (user.role === 'GUARD') {
    socket.join('role:guard');

    // Join assigned gate rooms
    if (Array.isArray(user.assignedGateIds)) {
      user.assignedGateIds.forEach((gate) => {
        const gateId = gate?._id ? gate._id.toString() : gate.toString();
        socket.join(`gate:${gateId}`);
      });
    }
  } else if (user.role === 'RESIDENT') {
    socket.join('role:resident');

    // Join resident's authorized flat room
    if (user.flatId) {
      const flatId = user.flatId?._id ? user.flatId._id.toString() : user.flatId.toString();
      socket.join(`flat:${flatId}`);
    }
  }
}
