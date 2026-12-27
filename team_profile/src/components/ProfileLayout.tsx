import { Link } from "react-router-dom";

export default function ProfileLayout() {
  return (
    <div className="container">
      <header className="page-header">
        <div className="brand">
          <img className="brand-logo" src="/savok-logo.png" alt="САВОК" />
          <span className="brand-sub">профиль команды</span>
        </div>
        <button className="btn-logout" id="logoutBtn">Выйти</button>
      </header>

      <section className="card">
        <Link className="quest-entry-link" to="/quest">
          К загадкам
        </Link>
      </section>

      <section className="card">
        <h2>О команде</h2>
        <div className="team-info">
          <div className="info-item">
            <div className="label">Название</div>
            <div className="value" id="teamName">-</div>
          </div>
          <div className="info-item">
            <div className="label">Капитан</div>
            <div className="value" id="teamCaptain">-</div>
          </div>
          <div className="info-item">
            <div className="label">Участников</div>
            <div className="value" id="teamMembersCount">-</div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Состав команды</h2>
        <div className="member-list" id="memberList"></div>
      </section>

      <dialog id="answerModal" className="answer-modal">
        <div className="answer-modal__header">
          <h3 id="answerModalTitle">Ответ на загадку</h3>
          <button type="button" className="answer-modal__close" id="answerModalClose" aria-label="Закрыть">×</button>
        </div>
        <div id="answerFormMount" className="answer-modal__body"></div>
      </dialog>
    </div>
  );
}