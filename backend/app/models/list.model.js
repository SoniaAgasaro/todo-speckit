export default (sequelize, Sequelize) => {
  const List = sequelize.define(
    "list",
    {
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
    },
    {
      hooks: {
        beforeValidate: (list) => {
          if (typeof list.name === "string") {
            list.name = list.name.trim();
          }
        },
      },
    },
  );

  return List;
};
