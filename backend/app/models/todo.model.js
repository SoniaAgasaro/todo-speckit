function storedDueDate(value) {
  if (value == null || value === "") {
    return null;
  }

  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const utcMidnight =
      value.getUTCHours() === 0 &&
      value.getUTCMinutes() === 0 &&
      value.getUTCSeconds() === 0 &&
      value.getUTCMilliseconds() === 0;
    const localMidnight =
      value.getHours() === 0 &&
      value.getMinutes() === 0 &&
      value.getSeconds() === 0 &&
      value.getMilliseconds() === 0;
    const useUtc = utcMidnight && !localMidnight;
    const year = useUtc ? value.getUTCFullYear() : value.getFullYear();
    const month = useUtc ? value.getUTCMonth() : value.getMonth();
    const day = useUtc ? value.getUTCDate() : value.getDate();

    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  return null;
}

export default (sequelize, Sequelize) => {
  const Todo = sequelize.define(
    "todo",
    {
      listId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      completed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      dueDate: {
        type: Sequelize.DATEONLY,
        allowNull: true,
        get() {
          return storedDueDate(this.getDataValue("dueDate"));
        },
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
    },
    {
      hooks: {
        beforeValidate: (todo) => {
          if (typeof todo.title === "string") {
            todo.title = todo.title.trim();
          }
        },
      },
    },
  );

  return Todo;
};
