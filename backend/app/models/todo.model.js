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
